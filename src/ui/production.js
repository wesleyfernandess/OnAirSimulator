// Produtora (#P5): interface autônoma de gestão — contratos, agenda, patrimônio,
// equipe e logística. Não edita app.js/index.html; o botão "Produtora" é injetado
// no cabeçalho por este módulo e chamado por src/ui/extras.js.
//
// Uso:
//   import { mountProduction } from './ui/production.js';
//   const prod = mountProduction();     // self-mount
//   prod.open(); prod.state(); prod.destroy();
//
// Persistência: `onair-produtora-v1` com o estado compartilhado pelos módulos
// src/data/contracts.js, crew.js e logistics.js. Nada aqui mexe na carreira,
// no inventário da loja, nas fases ou no motor de sinal.

import {
  MANAGEMENT_KEYS, acceptContract, allocateSimultaneous, applyAllocation,
  assetBuyPrice, assetSummary, bookingFromContract, bookingStatus, buyAsset,
  completeContract, createChallenge, declineContract, depreciateAsset,
  demandFromContract, detectConflicts, failureProbability, generateContract,
  inspectAsset, newManagementState, normalizeManagementState, repairAsset,
  rentAsset, schedulePreventive, seedFrom, simulateFailure, useAsset,
  validateContract,
} from '../data/contracts.js';
import {
  SKILLS, assignCrew, crewFitness, findCrew, findSubstitute,
  generateCrewPool, hireCrew, promoteCrew, releaseCrew, substituteCrew, trainCrew,
} from '../data/crew.js';
import {
  VEHICLE_TYPES, checkMaterials, createVehicle, loadPlan, loadVehicle,
  logisticsSummary, returnToStock, tripCost,
} from '../data/logistics.js';
import { CATALOG } from '../data/equipment.js';
import { shopItems } from './shop.js';

const number = (value, fallback = 0) => {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
};
const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[char]));
const money = (value) => {
  const n = Math.round(number(value));
  return `${n < 0 ? '-$' : '$'} ${Math.abs(n).toLocaleString('pt-BR')}`;
};
const clock = (iso) => {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleString('pt-BR', {
    day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit',
  });
};
const pct = (value) => `${Math.round(number(value))}%`;

const TABS = [
  { id: 'contracts', label: 'Contratos', hint: 'Gerar, aceitar e validar' },
  { id: 'schedule', label: 'Agenda', hint: 'Reservas e conflitos' },
  { id: 'assets', label: 'Patrimônio', hint: 'Unidades físicas' },
  { id: 'crew', label: 'Equipe', hint: 'Pessoas e competências' },
  { id: 'logistics', label: 'Logística', hint: 'Veículos e cargas' },
];

const STATUS_LABEL = {
  future: 'Futuro', prep: 'Preparação', live: 'Andamento', done: 'Concluído', planned: 'Planejado',
};

const safeStorage = (win) => {
  try { return win?.localStorage || null; } catch { return null; }
};

export function readState(storage, fallback = null) {
  try {
    const parsed = JSON.parse(storage?.getItem(MANAGEMENT_KEYS.state) || 'null');
    return parsed && typeof parsed === 'object' ? normalizeManagementState(parsed) : fallback;
  } catch { return fallback; }
}

export function saveState(storage, state) {
  if (!storage) return false;
  try {
    storage.setItem(MANAGEMENT_KEYS.state, JSON.stringify(state));
    return true;
  } catch { return false; }
}

const CSS = `
#prodOpen{border-color:#ffb21e!important;color:#ffb21e!important;background:#2a2414!important;font-weight:700}
#prodOpen:hover,#prodOpen:focus-visible{background:#ffb21e!important;color:#231700!important;outline:none}
#productionModal{--pb:#101318;--pc:#151a21;--pl:#3a4452;--pi:#f2f4f8;--pm:#9aa4b2;--pa:#ffb21e;position:fixed;inset:0;z-index:95;display:none;place-items:center;padding:12px;background:#000b;overflow:auto;font-family:Barlow,"Segoe UI",sans-serif;box-sizing:border-box}
#productionModal.show{display:grid}
#productionModal *{box-sizing:border-box}
#productionModal .prod-sheet{width:min(980px,100%);max-height:calc(100vh - 24px);max-height:calc(100svh - 24px);display:flex;flex-direction:column;background:var(--pb);border:1px solid var(--pl);border-radius:14px;box-shadow:0 24px 70px #000c;color:var(--pi);overflow:hidden}
#productionModal .prod-head{display:flex;align-items:flex-start;gap:10px;padding:14px 16px 10px;border-bottom:1px solid var(--pl);background:linear-gradient(180deg,#18202a,#101318)}
#productionModal .prod-head-copy{flex:1;min-width:0}
#productionModal .prod-kicker{margin:0;color:var(--pa);font:600 14px/1.1 "Barlow Condensed",sans-serif;letter-spacing:.04em}
#productionModal h2{margin:2px 0 0;font-size:28px;line-height:1.05}
#productionModal .prod-close{width:44px;height:44px;flex:none;border-radius:9px;border:1px solid var(--pl);background:var(--pc);color:var(--pi);font:700 24px/1 sans-serif;cursor:pointer;touch-action:manipulation}
#productionModal .prod-close:hover,#productionModal .prod-close:focus-visible{border-color:var(--pa);outline:none}
#productionModal .prod-tabs{display:flex;gap:4px;padding:8px 12px 0;border-bottom:1px solid var(--pl);overflow-x:auto;scrollbar-width:thin}
#productionModal .prod-tabs button{flex:none;min-height:44px;padding:0 12px;border:1px solid var(--pl);border-bottom:0;border-radius:8px 8px 0 0;background:var(--pc);color:var(--pm);font:700 14px/1 "Barlow Condensed",sans-serif;cursor:pointer;touch-action:manipulation}
#productionModal .prod-tabs button[aria-selected="true"]{border-color:var(--pa);color:var(--pa);background:#2a2414}
#productionModal .prod-tabs button:focus-visible{outline:2px solid var(--pa);outline-offset:2px}
#productionModal .prod-body{overflow-y:auto;overflow-x:hidden;padding:12px 16px 16px;min-width:0;scrollbar-width:thin;scrollbar-color:var(--pl) transparent}
#productionModal .prod-panel[hidden]{display:none}
#productionModal h3{margin:0 0 6px;color:var(--pa);font:700 19px/1.1 "Barlow Condensed",sans-serif}
#productionModal h4{margin:0 0 4px;font-size:15px;line-height:1.2}
#productionModal p{margin:0 0 8px;line-height:1.4}
#productionModal .prod-note{margin:0 0 8px;padding:8px 10px;border:1px solid #2c6b45;border-radius:8px;background:#10251a;color:#b7f7c8;font-size:12.5px;line-height:1.35}
#productionModal .prod-note[hidden],#productionModal .prod-error[hidden]{display:none}
#productionModal .prod-error{margin:0 0 8px;padding:8px 10px;border:1px solid #6b2c2c;border-radius:8px;background:#251012;color:#ffb4aa;font-size:12.5px;line-height:1.35}
#productionModal .prod-card{padding:10px;border:1px solid #2a323d;border-radius:9px;background:var(--pc);margin:0 0 8px;min-width:0}
#productionModal .prod-card-head{display:flex;align-items:baseline;gap:8px;flex-wrap:wrap;min-width:0}
#productionModal .prod-card-head b{min-width:0;overflow-wrap:anywhere}
#productionModal .prod-tag{margin-left:auto;padding:2px 7px;border-radius:99px;background:#2a2414;color:var(--pa);font:700 11px/1.4 "Barlow Condensed",sans-serif;white-space:nowrap}
#productionModal .prod-tag.bad{background:#3d1717;color:#ffb4aa}
#productionModal .prod-tag.ok{background:#10251a;color:#b7f7c8}
#productionModal .prod-meta{margin:5px 0 0;color:var(--pm);font-size:11.5px;line-height:1.45;overflow-wrap:anywhere}
#productionModal .prod-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:8px;margin:0 0 10px}
#productionModal .prod-field{min-width:0}
#productionModal .prod-field label{display:block;margin-bottom:3px;color:var(--pm);font-size:11px}
#productionModal .prod-field input,.prod-field select{width:100%;min-height:42px;border-radius:8px;border:1px solid var(--pl);background:#0c0f13;color:var(--pi);padding:0 8px;font:inherit;font-size:14px}
#productionModal .prod-field input:focus,.prod-field select:focus{outline:2px solid var(--pa);outline-offset:1px}
#productionModal .prod-actions{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}
#productionModal .prod-actions button{min-height:42px;padding:0 12px;border-radius:8px;border:1px solid var(--pa);background:#2a2414;color:var(--pa);font:700 13px/1 "Barlow Condensed",sans-serif;cursor:pointer;touch-action:manipulation}
#productionModal .prod-actions button:hover,#productionModal .prod-actions button:focus-visible{background:var(--pa);color:#231700;outline:none}
#productionModal .prod-actions button.ghost{border-color:var(--pl);background:var(--pc);color:var(--pi)}
#productionModal .prod-actions button.ghost:hover,#productionModal .prod-actions button.ghost:focus-visible{border-color:var(--pa);background:#1d2630;color:var(--pi)}
#productionModal .prod-list{list-style:none;margin:0;padding:0;display:grid;gap:5px}
#productionModal .prod-list li{min-width:0;padding:7px 9px;border:1px solid #2a323d;border-radius:7px;background:var(--pc);font-size:12.5px;line-height:1.35;overflow-wrap:anywhere}
#productionModal .prod-list li b{color:var(--pi)}
#productionModal .prod-list li span{color:var(--pm)}
#productionModal .prod-empty{margin:0;padding:10px;border:1px dashed var(--pl);border-radius:8px;color:var(--pm);font-size:12.5px;line-height:1.35}
#productionModal .prod-sub{margin:12px 0 6px;color:var(--pm);font:600 11px/1.1 "Barlow Condensed",sans-serif;letter-spacing:.08em;text-transform:uppercase}
@media(max-width:640px){
  #productionModal{padding:6px}
  #productionModal .prod-sheet{max-height:calc(100svh - 12px);border-radius:12px}
  #productionModal .prod-head{padding:11px 12px 8px}
  #productionModal h2{font-size:24px}
  #productionModal .prod-body{padding:8px 12px 12px}
  #productionModal .prod-tabs{padding:6px 8px 0}
  #productionModal .prod-tabs button{padding:0 10px;font-size:13px}
  #productionModal .prod-grid{grid-template-columns:1fr}
  #productionModal .prod-actions button{flex:1 1 140px}
}
@media(prefers-reduced-motion:reduce){#productionModal *{scroll-behavior:auto}}
`;

const shell = () => `<div class="prod-sheet" role="document">
  <header class="prod-head">
    <div class="prod-head-copy"><p class="prod-kicker">Gestão da produtora</p><h2 id="productionTitle">Produtora</h2></div>
    <button type="button" class="prod-close" data-prod-action="close" aria-label="Fechar produtora">×</button>
  </header>
  <div class="prod-tabs" role="tablist" aria-label="Áreas da produtora">
    ${TABS.map((tab, index) => `<button type="button" role="tab" id="prodTab-${tab.id}" data-prod-tab="${tab.id}" aria-controls="prodPanel-${tab.id}" aria-selected="${index === 0}" tabindex="${index === 0 ? '0' : '-1'}" title="${escapeHtml(tab.hint)}">${escapeHtml(tab.label)}</button>`).join('')}
  </div>
  <div class="prod-body">
    <div id="prodError" class="prod-error" role="alert" hidden></div>
    <div id="prodNote" class="prod-note" role="status" hidden></div>
    ${TABS.map((tab) => `<section id="prodPanel-${tab.id}" class="prod-panel" role="tabpanel" aria-labelledby="prodTab-${tab.id}" ${tab.id === 'contracts' ? '' : 'hidden'}></section>`).join('')}
  </div>
</div>`;

const REGISTRY = new WeakMap();

function noopApi(state) {
  return {
    root: null,
    destroyed: false,
    open() {}, close() {}, destroy() {},
    state: () => state,
    view: () => ({}),
    setState() {},
  };
}

export function mountProduction(options = {}) {
  const opts = options && typeof options === 'object' ? options : {};
  const doc = opts.doc ?? (typeof document !== 'undefined' ? document : null);
  const win = opts.win ?? (typeof window !== 'undefined' ? window : null);
  const storage = opts.storage === undefined ? safeStorage(win) : opts.storage;
  const catalog = opts.catalog || CATALOG;
  const buyable = shopItems(catalog);
  const canUseDom = Boolean(doc && doc.body && typeof doc.createElement === 'function');

  let state = normalizeManagementState(readState(storage, null) || newManagementState(opts.seed ?? 1));
  let view = { tab: 'contracts', seed: '2026', generated: null, crewPool: [], challenge: null, allocation: null, note: '', error: '', nowIso: '' };
  let destroyed = false;
  let lastFocus = null;

  if (!canUseDom) return noopApi(state);

  const previous = REGISTRY.get(doc);
  if (previous && !previous.destroyed) previous.destroy();

  let style = doc.getElementById('productionStyles');
  let ownsStyle = false;
  if (!style) {
    style = doc.createElement('style');
    style.id = 'productionStyles';
    style.textContent = CSS;
    (doc.head || doc.documentElement || doc.body).append(style);
    ownsStyle = true;
  }

  const modal = doc.createElement('div');
  modal.id = 'productionModal';
  modal.className = 'prod-modal';
  modal.setAttribute('role', 'dialog');
  modal.setAttribute('aria-modal', 'true');
  modal.setAttribute('aria-labelledby', 'productionTitle');
  modal.setAttribute('aria-hidden', 'true');
  modal.innerHTML = shell();
  doc.body.append(modal);

  const launcher = doc.createElement('button');
  launcher.id = 'prodOpen';
  launcher.type = 'button';
  launcher.className = 'btn';
  launcher.textContent = 'Produtora';
  launcher.title = 'Abrir gestão da produtora: contratos, agenda, equipe e logística';
  launcher.setAttribute('aria-haspopup', 'dialog');
  const header = doc.querySelector('.top') || doc.body.firstElementChild;
  const careerButton = doc.getElementById('bCareer');
  if (header && typeof header.insertBefore === 'function') header.insertBefore(launcher, careerButton || null);
  else doc.body.append(launcher);
  launcher.addEventListener('click', open);

  const el = {
    error: modal.querySelector('#prodError'),
    note: modal.querySelector('#prodNote'),
    panels: Object.fromEntries(TABS.map((tab) => [tab.id, modal.querySelector(`#prodPanel-${tab.id}`)])),
  };

  function setNotice(kind, message) {
    view = { ...view, note: kind === 'ok' ? message : '', error: kind === 'error' ? message : '' };
  }

  function commit(next, message) {
    state = normalizeManagementState(next);
    saveState(storage, state);
    if (message) setNotice('ok', message);
    render();
  }

  function field(id, label, value = '', type = 'text', extra = '') {
    return `<div class="prod-field"><label for="${id}">${escapeHtml(label)}</label><input id="${id}" type="${type}" value="${escapeHtml(value)}" ${extra}></div>`;
  }

  function select(id, label, options, selected = '') {
    return `<div class="prod-field"><label for="${id}">${escapeHtml(label)}</label><select id="${id}">${options.map((option) => {
      const value = typeof option === 'string' ? option : option.value;
      const name = typeof option === 'string' ? option : option.label;
      return `<option value="${escapeHtml(value)}"${String(value) === String(selected) ? ' selected' : ''}>${escapeHtml(name)}</option>`;
    }).join('')}</select></div>`;
  }

  function contractsHtml() {
    const generated = view.generated;
    const validation = generated ? validateContract(generated) : null;
    const generatedCard = generated ? `<article class="prod-card">
      <div class="prod-card-head"><b>${escapeHtml(generated.id)}</b><span class="prod-tag ${generated.viable ? 'ok' : 'bad'}">${generated.viable ? 'Solução viável' : 'Sem solução'}</span></div>
      <p class="prod-meta">${escapeHtml(generated.type)} · ${escapeHtml(generated.client)} · ${escapeHtml(generated.location)}<br>
      ${clock(generated.startsAt)} → ${clock(generated.endsAt)} (${generated.durationMin} min) · ${generated.distanceKm} km · público ${generated.crowd}<br>
      Verba ${money(generated.budget)} · custo da referência ${money(generated.referenceCost)} · ${generated.cameras} câmeras · ${generated.audio} áudio · GC ${generated.gc} · transmissão ${escapeHtml(generated.transmission)}<br>
      Requisitos: ${generated.requirements.length} · ${validation?.ok ? `motor aprovou (${money(validation.cost)})` : `motor reprovou: ${(validation?.failed || []).map((item) => item.id).join(', ') || 'sem solução'}`}</p>
      <p class="prod-meta">Restrições: ${escapeHtml(generated.restrictions.join(' · '))}</p>
      <div class="prod-actions">
        <button type="button" data-prod-action="accept-contract">Aceitar contrato</button>
        <button type="button" class="ghost" data-prod-action="decline-contract">Recusar</button>
        <button type="button" class="ghost" data-prod-action="book-contract">Agendar evento</button>
      </div>
    </article>` : '<p class="prod-empty">Gere um contrato para ver cliente, local, verba, equipe necessária e a solução viável validada pelo motor.</p>';

    const list = state.contracts.length
      ? `<ul class="prod-list">${state.contracts.map((contract) => `<li><b>${escapeHtml(contract.id)}</b> <span>· ${escapeHtml(contract.type)} · ${escapeHtml(contract.client)} · ${money(contract.budget)} · ${escapeHtml(contract.status)}</span>
        ${contract.status === 'accepted' ? `<div class="prod-actions"><button type="button" data-prod-action="book-contract" data-id="${escapeHtml(contract.id)}">Agendar</button><button type="button" class="ghost" data-prod-action="complete-contract" data-id="${escapeHtml(contract.id)}">Fechar e receber</button></div>` : ''}</li>`).join('')}</ul>`
      : '<p class="prod-empty">Nenhum contrato na carteira ainda.</p>';

    return `<h3>Contratos dinâmicos</h3>
      <p class="prod-meta">Sementes reproduzíveis: o mesmo número sempre gera o mesmo contrato. Todo contrato nasce com uma solução aprovada no motor.</p>
      <div class="prod-grid">
        ${field('prodSeed', 'Semente', view.seed, 'number', 'min="1"')}
        ${select('prodPhase', 'Fase de origem', [
          { value: 'all', label: 'Qualquer fase' },
          ...catalogChapters(),
        ], 'all')}
      </div>
      <div class="prod-actions"><button type="button" id="prodGenContract" data-prod-action="generate-contract">Gerar contrato</button></div>
      ${generatedCard}
      <p class="prod-sub">Carteira (${state.contracts.length})</p>${list}`;
  }

  function catalogChapters() {
    const seen = new Set();
    const list = [];
    for (const item of state.contracts) if (item.phaseId && !seen.has(item.phaseId)) { seen.add(item.phaseId); list.push(item.phaseId); }
    return list.length ? list : ['f1-forum', 'f2-podcast', 'f3-culto', 'f5-show', 'f6-futsal'];
  }

  function scheduleHtml() {
    const now = view.nowIso || state.schedule[0]?.prepAt || new Date().toISOString();
    const list = state.schedule.length
      ? `<ul class="prod-list">${state.schedule.map((booking) => {
        const status = bookingStatus(booking, now);
        const count = (key) => (booking.resources?.[key] || []).length;
        return `<li><b>${escapeHtml(booking.title)}</b> <span>· ${clock(booking.startsAt)} → ${clock(booking.endsAt)} · ${STATUS_LABEL[status] || status}<br>
          ${count('assets')} equipamento(s), ${count('crew')} pessoa(s), ${count('vehicles')} veículo(s) · ${escapeHtml(booking.location || 'local a definir')}</span></li>`;
      }).join('')}</ul>`
      : '<p class="prod-empty">Agende um contrato aceito ou rode o desafio de eventos simultâneos.</p>';

    const conflicts = detectConflicts(state);
    const conflictHtml = conflicts.length
      ? `<ul class="prod-list">${conflicts.slice(0, 12).map((item) => `<li><b>${escapeHtml(item.reason === 'overlap' ? 'Conflito de agenda' : 'Recurso indisponível')}</b> <span>· ${escapeHtml(item.kind)} ${escapeHtml(item.resourceId)} · ${escapeHtml(item.aTitle)}${item.bTitle ? ` × ${escapeHtml(item.bTitle)}` : ''}${item.overlapMin ? ` · ${item.overlapMin} min` : ''}</span></li>`).join('')}</ul>`
      : '<p class="prod-empty">Sem conflitos: nenhum equipamento, veículo ou pessoa está em dois eventos incompatíveis.</p>';

    const challenge = view.challenge;
    const challengeHtml = challenge ? `<p class="prod-sub">Desafio (2 eventos no mesmo horário)</p><ul class="prod-list">${challenge.map((event) => `<li><b>${escapeHtml(event.title)}</b> <span>· ${clock(event.startsAt)} → ${clock(event.endsAt)} · ${Object.entries(event.needs).filter(([, n]) => n > 0).map(([key, n]) => `${key}:${n}`).join(', ')}</span></li>`).join('')}</ul>
      <div class="prod-grid">${select('prodExtraRental', 'Se faltar recurso', [
        { value: 'no', label: 'Recusar evento' }, { value: 'yes', label: 'Locar extra' },
      ], view.extraRental ? 'yes' : 'no')}</div>
      <div class="prod-actions"><button type="button" id="prodAllocate" data-prod-action="allocate">Distribuir recursos</button>
      ${view.allocation ? '<button type="button" data-prod-action="apply-allocation">Aplicar distribuição</button>' : ''}</div>
      ${view.allocation ? `<p class="prod-meta">${view.allocation.ok ? 'Distribuição sem recusas' : `${view.allocation.declined.length} evento(s) recusado(s)`} · locações extras ${money(view.allocation.totalCost)}<br>
        Faltas: ${view.allocation.shortfalls.map((item) => `${item.eventId}: ${item.missing.map((gap) => `${gap.group} ${gap.have}/${gap.need}`).join(', ')}`).join(' | ') || 'nenhuma'}</p>` : ''}` : '';

    return `<h3>Agenda da produtora</h3>
      <p class="prod-meta">Reservas com preparação, andamento e conclusão. O conflito é detectado quando o mesmo recurso físico aparece em dois eventos com horários sobrepostos.</p>
      <div class="prod-actions"><button type="button" id="prodChallenge" data-prod-action="challenge">Criar desafio simultâneo</button></div>
      ${challengeHtml}
      <p class="prod-sub">Eventos (${state.schedule.length})</p>${list}
      <p class="prod-sub">Conflitos (${conflicts.length})</p>${conflictHtml}`;
  }

  function assetsHtml() {
    const summary = assetSummary(state);
    const options = buyable.map((item) => ({ value: item.id, label: `${item.name} · ${money(item.buyPrice)}` }));
    const list = state.assets.length
      ? `<ul class="prod-list">${state.assets.map((asset) => `<li data-asset="${escapeHtml(asset.assetId)}"><b>${escapeHtml(asset.assetId)} · ${escapeHtml(asset.name)}</b> <span>· ${asset.acquisition === 'own' ? 'próprio' : 'locado'} · condição ${pct(asset.condition)} · ${asset.hours} h · ${escapeHtml(asset.location)} · ${asset.available ? 'disponível' : 'indisponível'} · risco de falha ${pct(failureProbability(asset) * 100)}<br>
        Valor ${money(asset.value)} · diária ${money(asset.dailyPrice)} · reparos ${asset.maintenance?.repairs || 0} · falhas ${asset.maintenance?.failures || 0}</span>
        <div class="prod-actions">
          <button type="button" class="ghost" data-prod-action="inspect" data-id="${escapeHtml(asset.assetId)}">Inspecionar</button>
          <button type="button" class="ghost" data-prod-action="preventive" data-id="${escapeHtml(asset.assetId)}">Preventiva</button>
          <button type="button" class="ghost" data-prod-action="wear" data-id="${escapeHtml(asset.assetId)}">Registrar 8 h</button>
          <button type="button" class="ghost" data-prod-action="depreciate" data-id="${escapeHtml(asset.assetId)}">Depreciar 30 d</button>
          <button type="button" class="ghost" data-prod-action="fail" data-id="${escapeHtml(asset.assetId)}">Simular falha</button>
          <button type="button" class="ghost" data-prod-action="repair" data-id="${escapeHtml(asset.assetId)}">Reparar</button>
        </div></li>`).join('')}</ul>`
      : '<p class="prod-empty">Compre ou locue uma unidade para começar o patrimônio físico.</p>';

    return `<h3>Patrimônio físico</h3>
      <p class="prod-meta">Unidades individuais com assetId próprio — diferente do inventário por quantidade da loja. Compra = 8× a diária (mínimo $ 100). Desgaste: 0,25 ponto de condição por hora; depreciação: 1% ao dia.</p>
      <div class="prod-grid">
        ${select('prodAssetType', 'Equipamento', options, options[0]?.value)}
        ${field('prodRentDays', 'Dias de locação', '2', 'number', 'min="1"')}
      </div>
      <div class="prod-actions"><button type="button" id="prodBuyAsset" data-prod-action="buy-asset">Comprar</button><button type="button" id="prodRentAsset" data-prod-action="rent-asset">Locar</button></div>
      <p class="prod-meta">Total ${summary.total} unidade(s): ${summary.own} próprias, ${summary.rent} locadas, ${summary.available} disponíveis, ${summary.needingRepair} para reparo · valor ${money(summary.value)} · ${summary.totalHours} h de uso.</p>
      <p class="prod-sub">Unidades (${state.assets.length})</p>${list}`;
  }

  function crewHtml() {
    const stats = state.crew.reduce((acc, person) => {
      acc[person.role] = (acc[person.role] || 0) + 1;
      return acc;
    }, {});
    const list = state.crew.length
      ? `<ul class="prod-list">${state.crew.map((person) => {
        const fitness = crewFitness(person, person.role);
        return `<li data-crew="${escapeHtml(person.id)}"><b>${escapeHtml(person.name)}</b> <span>· ${escapeHtml(person.role)} · ${escapeHtml(person.specialty)} · ${escapeHtml(person.level)} · ${escapeHtml(person.availability)}<br>
          competências: ${SKILLS.map((skill) => `${skill} ${person.skills?.[skill] ?? 0}`).join(', ')}<br>
          experiência ${person.experience} evento(s) · confiabilidade ${pct(person.reliability)} · diária ${money(person.dailyRate)} · fitness ${fitness.score} (${fitness.fit ? 'apt' : fitness.reasons.join(', ')})<br>
          treinos ${(person.training || []).length} · histórico ${(person.history || []).length}</span>
          <div class="prod-actions">
            <button type="button" class="ghost" data-prod-action="train" data-id="${escapeHtml(person.id)}" data-skill="camera">Treinar câmera</button>
            <button type="button" class="ghost" data-prod-action="promote" data-id="${escapeHtml(person.id)}">Promover</button>
            <button type="button" class="ghost" data-prod-action="assign" data-id="${escapeHtml(person.id)}">Escalar</button>
            <button type="button" class="ghost" data-prod-action="substitute" data-id="${escapeHtml(person.id)}">Substituir</button>
            <button type="button" class="ghost" data-prod-action="release" data-id="${escapeHtml(person.id)}">Liberar</button>
          </div></li>`;
      }).join('')}</ul>`
      : '<p class="prod-empty">Gere um pool e contrate profissionais para montar a equipe.</p>';
    const pool = view.crewPool.length
      ? `<ul class="prod-list">${view.crewPool.map((person, index) => `<li><b>${escapeHtml(person.name)}</b> <span>· ${escapeHtml(person.role)} · ${escapeHtml(person.specialty)} · ${money(person.dailyRate)}/dia · confiabilidade ${pct(person.reliability)}</span>
        <div class="prod-actions"><button type="button" class="ghost" data-prod-action="hire" data-index="${index}">Contratar</button></div></li>`).join('')}</ul>`
      : '';
    return `<h3>Equipe da produtora</h3>
      <p class="prod-meta">Pessoas individuais: cargo, especialidade, competências 0–5, experiência, diária, disponibilidade, histórico, confiabilidade e nível. Treino Sobe competência e confiabilidade; promoção exige média ≥ 3 nas duas melhores competências e 3 eventos de experiência.</p>
      <div class="prod-grid">${field('prodCrewSeed', 'Semente do pool', view.seed, 'number', 'min="1"')}${field('prodCrewCount', 'Candidatos', '4', 'number', 'min="1" max="24"')}</div>
      <div class="prod-actions"><button type="button" id="prodGenerateCrew" data-prod-action="generate-crew">Buscar equipe</button></div>
      ${pool}
      <p class="prod-sub">Contratados (${state.crew.length})${Object.keys(stats).length ? ` · ${Object.entries(stats).map(([role, n]) => `${role}:${n}`).join(', ')}` : ''}</p>${list}`;
  }

  function logisticsHtml() {
    const summary = logisticsSummary(state);
    const assetOptions = state.assets.map((asset) => ({ value: asset.assetId, label: `${asset.assetId} · ${asset.name}` }));
    const crewOptions = state.crew.map((person) => ({ value: person.id, label: person.name }));
    const vehicleOptions = state.vehicles.map((vehicle) => ({ value: vehicle.vehicleId, label: `${vehicle.label} · ${vehicle.vehicleId}` }));
    const list = state.vehicles.length
      ? `<ul class="prod-list">${state.vehicles.map((vehicle) => {
        const cost = tripCost(vehicle, number(doc.getElementById('prodDistance')?.value, 40));
        return `<li data-vehicle="${escapeHtml(vehicle.vehicleId)}"><b>${escapeHtml(vehicle.label)} · ${escapeHtml(vehicle.vehicleId)}</b> <span>· ${vehicle.capacityKg} kg · ${vehicle.volumeM3} m³ · ${vehicle.seats} lugares · ${money(vehicle.dailyCost)}/dia · ${vehicle.consumption} L/100 km · ${vehicle.available ? 'disponível' : 'em uso'} · ${vehicle.mileageKm} km<br>
          carregado: ${(vehicle.loaded || []).join(', ') || 'nada'} · viagem de 40 km: ${money(cost.total)} (combustível ${money(cost.fuel)})</span>
          <div class="prod-actions"><button type="button" class="ghost" data-prod-action="return" data-id="${escapeHtml(vehicle.vehicleId)}">Retornar ao estoque</button></div></li>`;
      }).join('')}</ul>`
      : '<p class="prod-empty">Cadastre veículos para planejar o transporte.</p>';
    return `<h3>Logística e veículos</h3>
      <p class="prod-meta">Carro, utilitário, van, caminhão e unidade móvel com peso, volume, lugares, diária e consumo. O carregamento confer e capacidade antes de tirar o equipamento do estoque; o retorno devolve tudo.</p>
      <div class="prod-grid">
        ${select('prodVehicleKind', 'Tipo de veículo', Object.entries(VEHICLE_TYPES).map(([kind, spec]) => ({ value: kind, label: `${spec.label} · ${spec.capacityKg} kg` })), 'van')}
        ${field('prodDistance', 'Distância (km)', '40', 'number', 'min="0"')}
      </div>
      <div class="prod-actions"><button type="button" id="prodCreateVehicle" data-prod-action="create-vehicle">Adicionar veículo</button></div>
      <p class="prod-meta">Frota: ${summary.vehicles} veículo(s), ${summary.available} disponíveis, ${summary.loadedAssets} unidade(s) a bordo, ${summary.capacityKg} kg de capacidade.</p>
      <p class="prod-sub">Carregamento</p>
      <div class="prod-grid">
        ${select('prodLoadVehicle', 'Veículo', vehicleOptions.length ? vehicleOptions : [{ value: '', label: 'Sem veículo' }])}
        ${select('prodLoadAssets', 'Equipamento', assetOptions.length ? assetOptions : [{ value: '', label: 'Sem unidades' }])}
        ${select('prodLoadCrew', 'Profissional', [{ value: '', label: 'Nenhum' }, ...crewOptions])}
        ${field('prodLoadBoxes', 'Caixas de cabos', '1', 'number', 'min="0"')}
      </div>
      <div class="prod-actions"><button type="button" id="prodLoad" data-prod-action="load">Carregar</button><button type="button" class="ghost" id="prodCheck" data-prod-action="check">Conferir materiais</button></div>
      <p class="prod-sub">Frota (${state.vehicles.length})</p>${list}`;
  }

  const PANELS = { contracts: contractsHtml, schedule: scheduleHtml, assets: assetsHtml, crew: crewHtml, logistics: logisticsHtml };

  function render() {
    if (destroyed) return;
    el.error.textContent = view.error || '';
    el.error.hidden = !view.error;
    el.note.textContent = view.note || '';
    el.note.hidden = !view.note;
    for (const tab of TABS) {
      const panel = el.panels[tab.id];
      if (!panel) continue;
      panel.hidden = tab.id !== view.tab;
      if (tab.id === view.tab) panel.innerHTML = PANELS[tab.id]();
      const button = modal.querySelector(`[data-prod-tab="${tab.id}"]`);
      if (button) {
        button.setAttribute('aria-selected', String(tab.id === view.tab));
        button.setAttribute('tabindex', tab.id === view.tab ? '0' : '-1');
      }
    }
  }

  function setTab(id) {
    if (!TABS.some((tab) => tab.id === id)) return;
    view = { ...view, tab: id, error: '', note: '' };
    render();
  }

  function open() {
    if (destroyed) return;
    lastFocus = doc.activeElement;
    view = { ...view, error: '', note: '' };
    render();
    modal.classList.add('show');
    modal.setAttribute('aria-hidden', 'false');
    modal.querySelector(`[data-prod-tab="${view.tab}"]`)?.focus();
  }

  function close() {
    if (destroyed) return;
    modal.classList.remove('show');
    modal.setAttribute('aria-hidden', 'true');
    if (lastFocus && typeof lastFocus.focus === 'function' && doc.contains(lastFocus)) lastFocus.focus();
  }

  const value = (id) => modal.querySelector(`#${id}`)?.value ?? '';

  function action(name, button) {
    const id = button?.getAttribute('data-id') || '';
    let changed;
    if (name === 'close') return close();
    if (name === 'generate-contract') {
      const seed = value('prodSeed') || view.seed;
      const phase = value('prodPhase') || 'all';
      view.seed = String(seed);
      const contract = generateContract(seed, phase);
      view = { ...view, generated: contract, note: '', error: '' };
      render();
      return;
    }
    if (name === 'accept-contract') {
      if (!view.generated) return setNotice('error', 'Gere um contrato antes de aceitar.');
      changed = acceptContract(state, view.generated);
      commit(changed.state, changed.ok ? `Contrato ${view.generated.id} aceito.` : 'Contrato já está na carteira.');
      if (changed.ok) view = { ...view, generated: { ...view.generated, status: 'accepted' } };
      render();
      return;
    }
    if (name === 'decline-contract') {
      if (!view.generated) return;
      changed = declineContract(state, view.generated.id);
      commit(changed.state, changed.ok ? 'Contrato recusado.' : 'Contrato não encontrado.');
      return;
    }
    if (name === 'book-contract') {
      const contractId = id || view.generated?.id;
      const found = state.contracts.find((item) => item.id === contractId && item.status === 'accepted');
      if (!found) return setNotice('error', 'Aceite o contrato antes de agendar.');
      changed = bookingFromContract(state, contractId);
      setTab('schedule');
      commit(changed.state, changed.ok ? `Evento ${changed.booking.id} agendado.` : 'Não foi possível agendar.');
      return;
    }
    if (name === 'complete-contract') {
      changed = completeContract(state, id);
      commit(changed.state, changed.ok ? 'Contrato fechado e cachê registrado no razão.' : 'Contrato não encontrado.');
      render();
      return;
    }
    if (name === 'challenge') {
      const challenge = createChallenge(seedFrom(view.seed || 'produtora'));
      view = { ...view, challenge, allocation: null, nowIso: challenge[0].startsAt };
      setTab('schedule');
      setNotice('ok', 'Dois eventos no mesmo horário. Distribua os recursos físicos.');
      render();
      return;
    }
    if (name === 'allocate') {
      if (!view.challenge) return setNotice('error', 'Crie o desafio antes de distribuir.');
      view.extraRental = value('prodExtraRental') === 'yes';
      const result = allocateSimultaneous(state, view.challenge, { allowExtraRental: view.extraRental });
      view = { ...view, allocation: result };
      render();
      return;
    }
    if (name === 'apply-allocation') {
      if (!view.allocation) return;
      changed = applyAllocation(state, view.allocation, { events: view.challenge });
      commit(changed.state, `${changed.bookings.length} evento(s) com recursos reservados; ${changed.conflicts.length} conflito(s).`);
      view = { ...view, allocation: null, challenge: null };
      render();
      return;
    }
    if (name === 'buy-asset' || name === 'rent-asset') {
      const type = value('prodAssetType');
      if (!type) return setNotice('error', 'Escolha um equipamento.');
      const days = Math.max(1, Math.floor(number(value('prodRentDays'), 1)));
      changed = name === 'buy-asset' ? buyAsset(state, type) : rentAsset(state, type, { days });
      commit(changed.state, changed.ok
        ? `${changed.asset.assetId} ${name === 'buy-asset' ? 'comprado' : `locado por ${days} dia(s)`} por ${money(changed.cost)}.`
        : 'Não foi possível adicionar a unidade.');
      return;
    }
    if (['inspect', 'preventive', 'wear', 'depreciate', 'fail', 'repair'].includes(name)) {
      const map = {
        inspect: () => inspectAsset(state, id),
        preventive: () => schedulePreventive(state, id),
        wear: () => useAsset(state, id, 8),
        depreciate: () => depreciateAsset(state, id, 30),
        fail: () => simulateFailure(state, id),
        repair: () => repairAsset(state, id),
      };
      changed = map[name]();
      if (!changed.ok) return setNotice('error', 'Unidade não encontrada.');
      const message = {
        inspect: 'Inspeção registrada.', preventive: 'Preventiva agendada.',
        wear: '8 h de uso registradas; condição atualizada.',
        depreciate: 'Depreciação de 30 dias aplicada.',
        fail: changed.failed ? 'Falha simulada: unidade indisponível até o reparo.' : 'A unidade resistiu ao teste de falha.',
        repair: `Reparo concluído por ${money(changed.cost)}.`,
      }[name];
      commit(changed.state, message);
      return;
    }
    if (name === 'generate-crew') {
      const seed = value('prodCrewSeed') || view.seed;
      const count = Math.max(1, Math.min(24, Math.floor(number(value('prodCrewCount'), 4))));
      view = { ...view, crewPool: generateCrewPool(seed, count), seed: String(seed), note: 'Pool fictício gerado. Contrate quem tiver as competências que o contrato pede.' };
      render();
      return;
    }
    if (name === 'hire') {
      const person = view.crewPool[Number(button?.getAttribute('data-index'))];
      if (!person) return;
      changed = hireCrew(state, person);
      commit(changed.state, changed.ok ? `${person.name} contratado(a) por ${money(changed.cost)}.` : 'Não foi possível contratar.');
      return;
    }
    if (name === 'train' || name === 'promote' || name === 'assign' || name === 'release' || name === 'substitute') {
      const person = findCrew(state, id);
      if (!person) return setNotice('error', 'Profissional não encontrado.');
      if (name === 'train') changed = trainCrew(state, id, button?.getAttribute('data-skill') || 'camera', { intensive: true });
      if (name === 'promote') changed = promoteCrew(state, id);
      if (name === 'release') changed = releaseCrew(state, id);
      if (name === 'assign') {
        const booking = state.schedule[0];
        changed = booking ? assignCrew(state, id, booking.id, person.role) : { ok: false, reason: 'no-booking' };
      }
      if (name === 'substitute') {
        const booking = state.schedule[0];
        const substitute = booking ? findSubstitute(state, id, person.role) : null;
        changed = substitute && booking
          ? substituteCrew(state, booking.id, id, substitute.id, { role: person.role })
          : { ok: false, reason: 'no-substitute' };
      }
      if (!changed.ok) return setNotice('error', `Operação não disponível: ${changed.reason || 'sem condição'}.`);
      const message = {
        train: 'Treino concluído: competência e confiabilidade aumentaram.',
        promote: `${person.name} promovido(a) para ${changed.professional.level}.`,
        assign: `${person.name} escalado(a).`,
        release: `${person.name} liberado(a).`,
        substitute: `${person.name} substituído(a).`,
      }[name];
      commit(changed.state, message);
      return;
    }
    if (name === 'create-vehicle') {
      changed = createVehicle(state, { kind: value('prodVehicleKind') });
      commit(changed.state, `Veículo ${changed.vehicle.vehicleId} adicionado à frota.`);
      return;
    }
    if (name === 'load' || name === 'check') {
      const input = {
        vehicleId: value('prodLoadVehicle'),
        assetIds: [value('prodLoadAssets')].filter(Boolean),
        crewIds: [value('prodLoadCrew')].filter(Boolean),
        boxes: Math.max(0, Math.floor(number(value('prodLoadBoxes')))),
      };
      if (name === 'check') {
        const result = checkMaterials(state, { ...input, expected: input.assetIds });
        view = { ...view, note: '', error: '' };
        setNotice(result.ok ? 'ok' : 'error', result.ok
          ? `Conferência OK: ${result.present} unidade(s), sem faltas nem danos.`
          : `Conferência: faltam ${result.missing.length}, sobram ${result.unexpected.length}, danificadas ${result.damaged.length}.`);
        render();
        return;
      }
      const plan = loadPlan(state, input);
      if (!plan.ok) return setNotice('error', `Carga recusada: ${plan.issues.join('; ') || plan.reason}.`);
      changed = loadVehicle(state, input.vehicleId, input);
      commit(changed.state, `Carregado: ${plan.weightKg} kg, ${plan.volumeM3} m³, ${plan.passengers} pessoa(s).`);
      return;
    }
    if (name === 'return') {
      const distance = Math.max(0, number(value('prodDistance'), 0));
      changed = returnToStock(state, id, { distanceKm: distance });
      commit(changed.state, changed.ok
        ? `${changed.returned.length} unidade(s) de volta ao estoque; veículo liberado.`
        : 'Veículo não encontrado.');
    }
  }

  function onClick(event) {
    const tab = event.target?.closest?.('[data-prod-tab]');
    if (tab && modal.contains(tab)) return setTab(tab.getAttribute('data-prod-tab'));
    if (event.target === modal) return close();
    const button = event.target?.closest?.('[data-prod-action]');
    if (button && modal.contains(button)) action(button.getAttribute('data-prod-action'), button);
  }

  function onKeydown(event) {
    if (destroyed) return;
    if (event.key === 'Escape' && modal.classList.contains('show')) close();
    if (!modal.classList.contains('show')) return;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      const index = TABS.findIndex((tab) => tab.id === view.tab);
      const next = (index + (event.key === 'ArrowRight' ? 1 : TABS.length - 1)) % TABS.length;
      setTab(TABS[next].id);
      modal.querySelector(`[data-prod-tab="${TABS[next].id}"]`)?.focus();
    }
  }

  modal.addEventListener('click', onClick);
  doc.addEventListener('keydown', onKeydown);
  render();

  const api = {
    root: modal,
    launcher,
    get destroyed() { return destroyed; },
    open,
    close,
    state: () => state,
    view: () => ({ ...view }),
    setState(raw) {
      state = normalizeManagementState(raw);
      saveState(storage, state);
      render();
      return state;
    },
    destroy() {
      if (destroyed) return;
      destroyed = true;
      modal.removeEventListener('click', onClick);
      doc.removeEventListener('keydown', onKeydown);
      launcher.removeEventListener('click', open);
      launcher.remove();
      modal.remove();
      if (ownsStyle && style?.parentNode) style.parentNode.removeChild(style);
      REGISTRY.delete(doc);
    },
  };

  REGISTRY.set(doc, api);
  return api;
}
