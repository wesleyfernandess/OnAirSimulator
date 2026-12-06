// Controlador do portal interativo do Laboratório 3D (lab-3d.html).
// Zero dependências externas, compatível com CSP `script-src 'self'`.
import { CATALOG } from '../data/equipment.js';
import * as sceneState from '../data/scene-state.js';
import { STUDIO_EQUIPMENT, studioBenchState } from '../data/studio-layout.js';
import { mountStudio3d } from './studio3d.js';
import { mountStadium3d } from './stadium3d.js';
import { listVenueBlueprints, instantiateVenueBlueprint } from '../data/venue-kit-3d.js';
import { ASSETS3D_MANIFEST, validateSceneAsset } from '../data/assets3d-manifest.js';

const studioHost = document.getElementById('studio-host');
const stadiumHost = document.getElementById('stadium-host');
const kitHost = document.getElementById('kit-host');
const statsEl = document.querySelector('[data-lab-stats]');
const chainEl = document.querySelector('[data-lab-chain]');

const I18N = {
  pt: {
    tabStudio: 'Estúdio de Podcast 3D',
    tabStadium: 'Estádio 3D · Sports Engine',
    tabKit: 'Kit & Manifesto',
    syncLabel: 'SINCRONIA 2D↔3D:',
    btnStrip2: 'Cortar/Religar Régua B',
    btnSwitcher: 'Cortar/Religar Switcher',
    btnIncident: 'Simular Imprevisto',
    btnRecover: 'Recuperar Tudo'
  },
  en: {
    tabStudio: '3D Podcast Studio',
    tabStadium: '3D Stadium · Sports Engine',
    tabKit: 'Venue Kit & Manifest',
    syncLabel: '2D↔3D SYNC:',
    btnStrip2: 'Toggle Power Strip B',
    btnSwitcher: 'Toggle Switcher',
    btnIncident: 'Simulate Incident',
    btnRecover: 'Recover All'
  },
  es: {
    tabStudio: 'Estudio Podcast 3D',
    tabStadium: 'Estadio 3D · Sports Engine',
    tabKit: 'Kit y Manifiesto',
    syncLabel: 'SINCRONÍA 2D↔3D:',
    btnStrip2: 'Cortar/Activar Regleta B',
    btnSwitcher: 'Cortar/Activar Switcher',
    btnIncident: 'Simular Imprevisto',
    btnRecover: 'Recuperar Todo'
  }
};

function applyLang(code) {
  const dict = I18N[code] || I18N.pt;
  document.documentElement.lang = code === 'pt' ? 'pt-BR' : code;
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.getAttribute('data-i18n');
    if (dict[key]) el.textContent = dict[key];
  });
}
document.querySelector('[data-lab-lang]')?.addEventListener('change', (e) => applyLang(e.target.value));

function createCanonicalStudioState() {
  const bench = studioBenchState(CATALOG);
  const placements = STUDIO_EQUIPMENT.map((e) => ({
    uid: e.uid, type: e.type, fixed: !e.type,
    x: e.pose.x, y: e.pose.z, z: e.pose.y, rotationY: e.pose.yaw, zoneId: e.zone
  }));
  return sceneState.createSceneState({
    bench, catalog: CATALOG,
    venue: { id: 'estudio-podcast-a', placements, bounds: { width: 6.2, depth: 5.2 } }
  });
}

let canonicalState = createCanonicalStudioState();
const studioCtrl = mountStudio3d({
  host: studioHost,
  state: canonicalState,
  catalog: CATALOG,
  sceneState,
  autoload: false
});

let incidentNote = '';
let incidentStep = 0;

function updateQuickStats() {
  const snap = studioCtrl.getSnapshot();
  const byUid = new Map(snap.devices.map((d) => [d.uid, d]));
  const totalLen = snap.cables.reduce((s, c) => s + (c.length || 0), 0);
  const totalCost = snap.cables.reduce((s, c) => s + (sceneState.cableCost(canonicalState, c.id) || 0), 0);
  const onAirTxt = snap.signals.onAir ? 'NO AR' : 'FORA DO AR';
  if (statsEl) {
    statsEl.textContent = `${onAirTxt} · ${snap.power.on} ligados · ${snap.cables.length} cabos (${totalLen.toFixed(1)} m · $${totalCost}) · PGM: ${snap.monitorSource.label}`;
  }
  if (chainEl) {
    const pgmUid = snap.monitorSource.uid || 'cam-01';
    const hops = [
      { label: 'Energia A/B', ok: byUid.get('regua-01')?.active && byUid.get('regua-02')?.active, warn: byUid.get('regua-01')?.active || byUid.get('regua-02')?.active },
      { label: `Fonte (${pgmUid})`, ok: Boolean(byUid.get(pgmUid)?.active) },
      { label: 'Switcher', ok: Boolean(byUid.get('switcher-01')?.active) },
      { label: 'Monitor PGM', ok: Boolean(byUid.get('monitor-01')?.active && snap.monitorSource.live) },
      { label: 'Roteador → Internet', ok: Boolean(byUid.get('router-01')?.active && snap.signals.onAir) }
    ];
    const parts = hops.map((h) => {
      const cls = h.ok ? 'ok' : (h.warn ? 'warn' : 'err');
      return `<span class="lab-hop ${cls}">${h.label}</span>`;
    }).join('<span class="lab-arrow">→</span>');
    const diag = incidentNote
      ? `<span class="lab-diag">${incidentNote}</span>`
      : (snap.signals.onAir ? '<span class="lab-diag" style="color:#67e6a8">Cadeia íntegra até a internet</span>' : '<span class="lab-diag" style="color:#ff7b72">Sinal interrompido — verifique energia/cabos</span>');
    chainEl.innerHTML = `${parts}${diag}`;
  }
}
updateQuickStats();
studioHost.addEventListener('onair:studio3d', updateQuickStats);

function simulateIncident() {
  const kind = incidentStep % 3;
  incidentStep += 1;
  if (kind === 0) {
    studioCtrl.setPower('regua-02', false);
    incidentNote = 'IMPREVISTO 1/3: Queda da Régua B — luz key, monitor e PC sem energia!';
  } else if (kind === 1) {
    studioCtrl.setPower('regua-02', true);
    studioCtrl.setPower('router-01', false);
    incidentNote = 'IMPREVISTO 2/3: Roteador caiu — transmissão fora do ar (placa ON AIR apagada)!';
  } else {
    studioCtrl.setPower('router-01', true);
    studioCtrl.setPower('switcher-01', false);
    incidentNote = 'IMPREVISTO 3/3: Falha no Switcher — monitor sem fonte de programa!';
  }
  updateQuickStats();
}

function recoverAll() {
  for (const uid of ['regua-01', 'regua-02', 'switcher-01', 'router-01', 'light-key-01', 'monitor-01']) {
    studioCtrl.setPower(uid, true);
  }
  incidentNote = '';
  updateQuickStats();
}

function setProgramSource(camUid) {
  canonicalState.bench.routes = { 'switcher-01': { program: { uid: camUid, port: 'out-hdmi-1' } } };
  studioCtrl.update(canonicalState);
  document.querySelectorAll('[data-lab-action^="pgm-"]').forEach((b) => {
    b.classList.toggle('active', b.getAttribute('data-lab-action') === `pgm-${camUid === 'cam-01' ? 'cam1' : 'cam2'}`);
  });
  updateQuickStats();
}

function toggleDevice(uid) {
  studioCtrl.togglePower(uid);
  updateQuickStats();
}

document.querySelector('[data-lab-action="pgm-cam1"]')?.addEventListener('click', () => setProgramSource('cam-01'));
document.querySelector('[data-lab-action="pgm-cam2"]')?.addEventListener('click', () => setProgramSource('cam-02'));
document.querySelector('[data-lab-action="toggle-strip2"]')?.addEventListener('click', () => toggleDevice('regua-02'));
document.querySelector('[data-lab-action="toggle-switcher"]')?.addEventListener('click', () => toggleDevice('switcher-01'));
document.querySelector('[data-lab-action="incident"]')?.addEventListener('click', simulateIncident);
document.querySelector('[data-lab-action="recover"]')?.addEventListener('click', recoverAll);

// Estádio 3D montado sob demanda para economizar CPU/GPU quando a aba está oculta.
let stadiumCtrl = null;
function ensureStadium() {
  if (!stadiumCtrl) {
    stadiumCtrl = mountStadium3d({ host: stadiumHost, seed: 'estadio-lab-portal', autoStart: true });
  } else {
    stadiumCtrl.resume();
  }
}

// Kit reutilizável + Manifesto de Assets
function renderKit() {
  if (kitHost.dataset.rendered) return;
  kitHost.dataset.rendered = '1';
  const blueprints = listVenueBlueprints();
  const grid = document.createElement('div');
  grid.className = 'lab-kit-grid';
  for (const bp of blueprints) {
    const inst = instantiateVenueBlueprint(bp.id, CATALOG);
    const st = sceneState.createSceneState({ bench: inst.bench, venue: inst.venue, catalog: CATALOG });
    const summary = sceneState.sceneSummary(st);
    const card = document.createElement('article');
    card.className = 'lab-card';
    card.innerHTML = `<h3>${bp.name}</h3>
      <p>ID: <code>${bp.id}</code> · ${bp.bounds.width}×${bp.bounds.depth}×${bp.bounds.height} m</p>
      <p>Zonas: ${bp.zones.join(', ')}</p>
      <p>Equipamentos validados no catálogo: <strong>${summary.devices.length}</strong> (0 inventário paralelo)</p>`;
    grid.appendChild(card);
  }
  const wrap = document.createElement('div');
  wrap.className = 'lab-table-wrap';
  const validCount = ASSETS3D_MANIFEST.filter((a) => validateSceneAsset(a).ok).length;
  wrap.innerHTML = `<h3 style="margin:0 0 8px;color:#ffb21e">Manifesto Canônico de Assets 3D (${validCount}/${ASSETS3D_MANIFEST.length} aprovados pelo validador de segurança)</h3>`;
  const table = document.createElement('table');
  table.className = 'lab-table';
  table.innerHTML = '<thead><tr><th>ID</th><th>Escopo</th><th>Licença</th><th>Dimensões (m)</th><th>LOD (H/M/L tri)</th></tr></thead><tbody></tbody>';
  const tbody = table.querySelector('tbody');
  for (const a of ASSETS3D_MANIFEST) {
    const tr = document.createElement('tr');
    tr.innerHTML = `<td><code>${a.id}</code></td><td>${a.scope}</td><td>${a.licenca}</td><td>${a.dimensoes.w}×${a.dimensoes.d}×${a.dimensoes.h}</td><td>${a.lod.high} / ${a.lod.medium} / ${a.lod.low}</td>`;
    tbody.appendChild(tr);
  }
  wrap.appendChild(table);
  kitHost.append(grid, wrap);
}

// Navegação por abas
const tabs = document.querySelectorAll('[data-lab-tab]');
const panels = {
  studio: document.getElementById('panel-studio'),
  stadium: document.getElementById('panel-stadium'),
  kit: document.getElementById('panel-kit')
};

tabs.forEach((btn) => {
  btn.addEventListener('click', () => {
    const target = btn.getAttribute('data-lab-tab');
    tabs.forEach((b) => {
      const on = b === btn;
      b.classList.toggle('active', on);
      b.setAttribute('aria-selected', String(on));
    });
    for (const [k, panel] of Object.entries(panels)) {
      panel.hidden = k !== target;
      panel.classList.toggle('active', k === target);
    }
    if (target === 'stadium') {
      ensureStadium();
    } else if (stadiumCtrl) {
      stadiumCtrl.pause();
    }
    if (target === 'kit') renderKit();
  });
});

window.__LAB3D = { studioCtrl, get stadiumCtrl() { return stadiumCtrl; }, canonicalState };
