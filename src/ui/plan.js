// Painel de planejamento autocontido: planta 2D, visita técnica, documentação
// e presets. Não altera app.js/index.html nem a bancada: recebe tudo por
// parâmetros e devolve consequências por callbacks.
import { CATALOG } from '../data/equipment.js';
import { BRIEFINGS } from '../data/briefings.js';
import {
  buildVenue, venueFromBench, technicalVisit, validateVisit, applyVisit,
  venueProblems, VENUE_EXPORTS, VENUE_ZONES
} from '../data/venues.js';
import { EXAMPLE_PRESETS, listPresets, savePreset, duplicatePreset, renamePreset,
  favoritePreset, exportPreset, importPreset, applyPresetGroups } from '../data/presets.js';

const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[c]));

const CSS = `
#onair-plan{font-family:Barlow,system-ui,sans-serif;color:#e8eef6;background:#111820;border:1px solid #2c333c;border-radius:12px;padding:14px;margin:12px 0;max-width:100%;box-sizing:border-box}
#onair-plan h3{margin:0 0 6px;font-size:18px}
#onair-plan h4{margin:14px 0 6px;font-size:15px;color:#ffb21e}
#onair-plan p.small,#onair-plan .opl-hint{color:#aeb9c7;font-size:13px;line-height:1.4;margin:4px 0 10px}
.opl-head{display:flex;flex-wrap:wrap;align-items:center;gap:8px;justify-content:space-between}
.opl-stats{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}
.opl-stat{background:#18212b;border:1px solid #2c333c;border-radius:8px;padding:6px 9px;font-size:12px}
.opl-stat b{color:#ffb21e}
.opl-grid{display:grid;grid-template-columns:minmax(0,1.4fr) minmax(240px,1fr);gap:12px}
.opl-panel{background:#18212b;border:1px solid #2c333c;border-radius:10px;padding:10px;min-width:0}
.opl-diagram{width:100%;height:auto;max-height:420px;overflow:auto;border-radius:8px;background:#0e141b}
.opl-diagram svg{display:block;width:100%;height:auto;min-width:320px}
.opl-zones{display:flex;flex-wrap:wrap;gap:5px;margin:8px 0}
.opl-zone{border:1px solid #3a4756;border-radius:999px;padding:3px 8px;font-size:12px;color:#cdd8e5;background:#202a35}
.opl-zone b{color:#ffb21e}
.opl-field{display:flex;flex-direction:column;gap:3px;margin:7px 0}
.opl-field span{font-size:12px;color:#cdd8e5}
.opl-field select,.opl-json{width:100%;box-sizing:border-box;background:#0e141b;color:#e8eef6;border:1px solid #2c333c;border-radius:7px;padding:7px;font:inherit;font-size:13px}
.opl-json{min-height:86px;font-family:ui-monospace,monospace;font-size:12px}
.opl-actions{display:flex;flex-wrap:wrap;gap:6px;margin:9px 0}
.opl-actions button{font:inherit;font-size:13px;padding:7px 10px;border:1px solid #3a4756;border-radius:8px;background:#202a35;color:#e8eef6;cursor:pointer}
.opl-actions button:hover,.opl-actions button:focus-visible{border-color:#ffb21e;outline:none}
.opl-result{margin:7px 0;padding:8px 10px;border-left:3px solid #2fcf63;background:#16261c;border-radius:6px;font-size:13px;line-height:1.45}
.opl-result.bad{border-left-color:#ec3b32;background:#281616}
.opl-list{margin:6px 0;padding-left:18px;font-size:13px;line-height:1.5}
.opl-list li{margin:2px 0}
.opl-out{width:100%;min-height:120px;max-height:260px;overflow:auto;box-sizing:border-box;background:#0e141b;color:#cfe0f2;border:1px solid #2c333c;border-radius:8px;padding:9px;font:12px/1.4 ui-monospace,monospace;white-space:pre-wrap;overflow-wrap:anywhere}
.opl-problems{color:#f3c9c5}
@media(max-width:780px){.opl-grid{grid-template-columns:1fr}#onair-plan{padding:10px}.opl-diagram{max-height:300px}.opl-actions button{min-height:40px}}
`;

function resolvePhase(phase) {
  if (phase && typeof phase === 'object') return phase;
  const id = String(phase || '');
  return BRIEFINGS.find((p) => p.id === id) || BRIEFINGS[0] || { id: 'custom', notes: [], venue: [] };
}

export function mountPlan({ doc = globalThis.document, win = globalThis.window, storage = null,
  host = null, phase = null, getBench = null, catalog = CATALOG,
  onConstraints = null, onApplyPreset = null, seed = 1 } = {}) {
  if (!doc || !doc.createElement) return { el: null, render: () => {}, destroy: () => {} };

  if (!doc.getElementById('onair-plan-style')) {
    const style = doc.createElement('style');
    style.id = 'onair-plan-style';
    style.textContent = CSS;
    doc.head.appendChild(style);
  }
  const el = host || doc.createElement('section');
  el.id = 'onair-plan';
  el.className = 'onair-plan';
  el.innerHTML = `
    <div class="opl-head"><div><h3>Planta física e visita técnica</h3>
      <p class="small">A planta usa os mesmos equipamentos da bancada (mesmo uid). Posição define distância, comprimento de cabo e tomadas.</p></div>
      <span class="opl-stat" id="opl-phase"></span></div>
    <div class="opl-stats" id="opl-stats"></div>
    <div class="opl-grid">
      <div class="opl-panel">
        <h4>Planta 2D</h4>
        <div class="opl-diagram" id="opl-diagram"></div>
        <div class="opl-zones" id="opl-zones"></div>
        <h4>Problemas de planejamento</h4>
        <ul class="opl-list opl-problems" id="opl-problems"></ul>
      </div>
      <div class="opl-panel">
        <h4>Visita técnica</h4>
        <p class="opl-hint">Anote o que você viu no local. As respostas viram distâncias e restrições na montagem.</p>
        <form id="opl-visit-form"></form>
        <div class="opl-actions"><button type="button" id="opl-validate">Validar visita</button></div>
        <div class="opl-result" id="opl-visit-result" aria-live="polite"></div>
      </div>
    </div>
    <div class="opl-grid">
      <div class="opl-panel">
        <h4>Documentação automática</h4>
        <div class="opl-actions">
          <button type="button" data-export="diagram">Diagrama SVG</button>
          <button type="button" data-export="bom">BOM JSON</button>
          <button type="button" data-export="cableList">Cabos CSV</button>
          <button type="button" data-export="portMap">Mapa de portas</button>
          <button type="button" data-export="checklist">Checklist HTML</button>
          <button type="button" data-export="contingency">Contingência JSON</button>
        </div>
        <pre class="opl-out" id="opl-out" data-kind=""></pre>
      </div>
      <div class="opl-panel">
        <h4>Presets</h4>
        <p class="opl-hint">Somente grupos do catálogo: nenhum código é executado na importação.</p>
        <label class="opl-field"><span>Preset</span><select id="opl-preset-select"></select></label>
        <div class="opl-actions">
          <button type="button" id="opl-apply-preset">Aplicar grupos</button>
          <button type="button" id="opl-preset-save">Salvar</button>
          <button type="button" id="opl-preset-duplicate">Duplicar</button>
          <button type="button" id="opl-preset-fav">Favoritar</button>
          <button type="button" id="opl-preset-export">Exportar JSON</button>
          <button type="button" id="opl-preset-import">Importar JSON</button>
        </div>
        <textarea class="opl-json" id="opl-preset-json" spellcheck="false" aria-label="JSON do preset"></textarea>
      </div>
    </div>`;
  if (!host) doc.body.appendChild(el);

  const q = (sel) => el.querySelector(sel);
  const currentPhase = { value: resolvePhase(typeof phase === 'function' ? phase() : phase) };
  const currentSeed = seed;
  const state = {
    bench: null, venue: null, visit: null, answers: {}, result: null, preset: null
  };
  const benchOf = () => {
    if (state.bench) return state.bench;
    try {
      const b = typeof getBench === 'function' ? getBench() : getBench;
      return b && Array.isArray(b.devices) ? b : { devices: [], cables: [] };
    } catch { return { devices: [], cables: [] }; }
  };

  function renderStats() {
    const v = state.venue || {};
    const counts = VENUE_ZONES.map((z) => {
      const n = (v.placements || []).filter((p) => p.zoneId === z.id).length;
      return `<span class="opl-zone" data-zone="${esc(z.id)}">${esc(z.name)} <b>${n}</b></span>`;
    }).join('');
    q('#opl-phase').textContent = currentPhase.value.id;
    q('#opl-stats').innerHTML =
      `<span class="opl-stat"><b>${(v.placements || []).length}</b> equipamento(s)</span>` +
      `<span class="opl-stat"><b>${(v.cables || []).length}</b> cabo(s)</span>` +
      `<span class="opl-stat"><b>${VENUE_ZONES.length}</b> zonas</span>`;
    q('#opl-zones').innerHTML = counts;
  }

  function renderDiagram() {
    const svg = VENUE_EXPORTS.diagram(state.venue, benchOf(), catalog);
    q('#opl-diagram').innerHTML = svg;
    const problems = venueProblems(state.venue || {}, catalog);
    q('#opl-problems').innerHTML = problems.length
      ? problems.map((p) => `<li data-kind="${esc(p.kind)}">${esc(p.msg)}</li>`).join('')
      : '<li>Sem problemas de planta até aqui.</li>';
    renderStats();
  }

  function renderVisit() {
    const form = q('#opl-visit-form');
    form.innerHTML = '';
    for (const pt of state.visit.points) {
      const label = doc.createElement('label');
      label.className = 'opl-field';
      const caption = doc.createElement('span');
      caption.textContent = pt.title;
      const select = doc.createElement('select');
      select.setAttribute('aria-label', pt.title);
      select.dataset.point = pt.id;
      const empty = doc.createElement('option');
      empty.value = '';
      empty.textContent = 'Não observei';
      select.appendChild(empty);
      for (const opt of pt.options) {
        const o = doc.createElement('option');
        o.value = opt.id;
        o.textContent = opt.label;
        select.appendChild(o);
      }
      select.value = state.answers[pt.id] || '';
      select.onchange = () => { state.answers[pt.id] = select.value; };
      label.appendChild(caption);
      label.appendChild(select);
      form.appendChild(label);
    }
    const box = q('#opl-visit-result');
    if (state.result) {
      box.className = `opl-result${state.result.ok ? '' : ' bad'}`;
      box.textContent = `${state.result.messages[0]} Consequências: ${state.result.constraints.outlets} tomadas, ` +
        `${state.result.constraints.cameraFar} câmera(s) distante(s), ` +
        `${state.result.constraints.requiresBackupPower ? 'energia de reserva exigida' : 'sem exigência de energia de reserva'}. ` +
        (state.result.missed.length ? `Não anotados: ${state.result.missed.map((m) => m.category).join(', ')}.` : 'Todos os pontos anotados.');
    } else {
      box.className = 'opl-result';
      box.textContent = 'A visita ainda não foi validada.';
    }
  }

  function renderPresetList() {
    const sel = q('#opl-preset-select');
    sel.innerHTML = '';
    const add = (p, prefix) => {
      const o = doc.createElement('option');
      o.value = prefix + p.id;
      o.textContent = `${p.name}${prefix ? ' (salvo)' : ''}`;
      sel.appendChild(o);
    };
    EXAMPLE_PRESETS.forEach((p) => add(p, ''));
    listPresets({ storage }).forEach((p) => add(p, 'saved:'));
    if (state.preset) sel.value = (sel.querySelector(`[value="${state.preset.id}"]`) ? state.preset.id : `saved:${state.preset.id}`);
  }

  function presetFromSelect() {
    const raw = q('#opl-preset-select').value || '';
    if (raw.startsWith('saved:')) return listPresets({ storage }).find((p) => p.id === raw.slice(6)) || null;
    return EXAMPLE_PRESETS.find((p) => p.id === raw) || null;
  }

  function validate() {
    state.result = validateVisit(state.answers, currentPhase.value, {
      seed: currentSeed, points: state.visit.points, expected: state.visit.expected
    });
    const constrained = applyVisit(buildVenue(currentPhase.value, currentSeed), state.result.constraints);
    state.venue = venueFromBench(benchOf(), currentPhase.value, { venue: constrained });
    renderVisit();
    renderDiagram();
    if (typeof onConstraints === 'function') onConstraints(state.result.constraints, state.result);
    return state.result;
  }

  function runExport(kind) {
    const fn = VENUE_EXPORTS[kind];
    if (!fn) return '';
    const str = fn(state.venue, benchOf(), catalog);
    const out = q('#opl-out');
    out.textContent = str;
    out.dataset.kind = kind;
    return str;
  }

  function rebuild(replace = false) {
    const b = benchOf();
    const base = replace ? buildVenue(currentPhase.value, currentSeed, state.venue?.visit || null) : (state.venue || buildVenue(currentPhase.value, currentSeed));
    state.bench = b;
    state.venue = venueFromBench(b, currentPhase.value, { venue: base });
    renderDiagram();
  }

  el.addEventListener('click', (ev) => {
    const t = ev.target;
    const exportKind = t?.getAttribute?.('data-export');
    if (exportKind) { runExport(exportKind); return; }
    switch (t?.id) {
      case 'opl-validate': validate(); break;
      case 'opl-apply-preset': {
        const preset = presetFromSelect();
        if (!preset) break;
        const r = applyPresetGroups(preset, benchOf(), { catalog });
        state.preset = preset;
        state.bench = r.bench;
        state.venue = venueFromBench(r.bench, currentPhase.value, { venue: state.venue || buildVenue(currentPhase.value, currentSeed) });
        renderDiagram();
        if (typeof onApplyPreset === 'function') onApplyPreset(r.bench, r);
        break;
      }
      case 'opl-preset-save': {
        const preset = presetFromSelect();
        if (!preset) break;
        const r = savePreset(preset, { storage });
        state.preset = r.preset || preset;
        renderPresetList();
        q('#opl-preset-json').value = exportPreset(state.preset, { storage }) || '';
        break;
      }
      case 'opl-preset-duplicate': {
        const preset = presetFromSelect();
        if (!preset) break;
        const r = duplicatePreset(preset.id, { storage });
        if (r.ok) state.preset = r.preset;
        renderPresetList();
        break;
      }
      case 'opl-preset-fav': {
        const preset = presetFromSelect();
        if (!preset) break;
        const found = listPresets({ storage }).find((x) => x.id === preset.id);
        const r = found ? favoritePreset(preset.id, { storage, favorite: !found.favorite }) : savePreset({ ...preset, favorite: true }, { storage });
        if (r.preset) state.preset = r.preset;
        renderPresetList();
        break;
      }
      case 'opl-preset-export': {
        const preset = presetFromSelect();
        q('#opl-preset-json').value = preset ? (exportPreset(preset, { storage }) || '') : '';
        break;
      }
      case 'opl-preset-import': {
        const r = importPreset(q('#opl-preset-json').value, { storage });
        const box = q('#opl-visit-result');
        box.className = `opl-result${r.ok ? '' : ' bad'}`;
        box.textContent = r.ok ? `Preset ${r.preset.name} importado.` : `Importação recusada: ${r.errors.join(' ')}`;
        if (r.ok) { state.preset = r.preset; renderPresetList(); }
        break;
      }
      default: break;
    }
  });

  state.visit = technicalVisit(currentPhase.value, currentSeed);
  rebuild(true);
  renderVisit();
  renderPresetList();
  runExport('checklist');

  return {
    el,
    render: () => rebuild(false),
    refresh: () => rebuild(true),
    getVenue: () => state.venue,
    getVisit: () => ({ visit: state.visit, result: state.result, answers: { ...state.answers } }),
    getBench: benchOf,
    export: runExport,
    validate,
    destroy: () => el.remove()
  };
}
