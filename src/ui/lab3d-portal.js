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

function updateQuickStats() {
  const snap = studioCtrl.getSnapshot();
  const totalLen = snap.cables.reduce((s, c) => s + (c.length || 0), 0).toFixed(1);
  const onAirTxt = snap.signals.onAir ? 'NO AR' : 'FORA DO AR';
  if (statsEl) {
    statsEl.textContent = `${onAirTxt} · ${snap.power.on} ligados · ${snap.cables.length} cabos (${totalLen} m) · PGM: ${snap.monitorSource.label}`;
  }
}
updateQuickStats();
studioHost.addEventListener('onair:studio3d', updateQuickStats);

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
