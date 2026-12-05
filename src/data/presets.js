// Presets declarativos: grupos de equipamentos do catálogo real, sem código
// executável, com schema versionado, validação na importação e storage isolado.
import { CATALOG } from './equipment.js';

export const PRESET_VERSION = 1;
export const PRESET_STORAGE_KEY = 'onair-presets-v1';
const MAX_GROUPS = 40;
const MAX_COUNT = 20;
const ID_RE = /^[a-z0-9][a-z0-9-]{1,47}$/;
const CODE_RE = /(\bfunction\s*\(|=>|\beval\s*\(|\bnew\s+Function\b|<script|__proto__|constructor\s*\(|\bimport\s*\()/i;
const KEYS = new Set(['version', 'id', 'name', 'description', 'category', 'phase', 'tags', 'groups', 'favorite']);

// Oito exemplos pedidos. `groups` usa só ids do catálogo: nada de uid, código
// ou porta. Aplicar um preset never liga cabos — a bancada continua mandando.
export const EXAMPLE_PRESETS = Object.freeze([
  {
    version: PRESET_VERSION, id: 'preset-podcast', name: 'Podcast 2 câmeras', category: 'Estúdio',
    description: 'Dois planos, três microfones e retorno nos fones.', phase: 'f2-podcast',
    tags: ['podcast', 'estúdio'], favorite: false,
    groups: [{ type: 'cam-fixa', count: 2 }, { type: 'switcher', count: 1 }, { type: 'mic-fio', count: 3 },
      { type: 'mesa-som', count: 1 }, { type: 'amp-fone', count: 1 }, { type: 'fone', count: 3 },
      { type: 'monitor', count: 1 }, { type: 'operador', count: 1 }]
  },
  {
    version: PRESET_VERSION, id: 'preset-culto', name: 'Culto com banda', category: 'Evento',
    description: 'Palco, SDI para câmeras longe, telão e mesa do PA.', phase: 'f3-culto',
    tags: ['culto', 'sdi'], favorite: false,
    groups: [{ type: 'cam-fixa', count: 3 }, { type: 'conv-hdmi-sdi', count: 2 }, { type: 'cap-sdi', count: 1 },
      { type: 'pc', count: 1 }, { type: 'mic-amb', count: 1 }, { type: 'monitor', count: 1 },
      { type: 'tripe', count: 3 }, { type: 'operador', count: 1 }]
  },
  {
    version: PRESET_VERSION, id: 'preset-show', name: 'Show ao vivo', category: 'Palco',
    description: 'Quatro câmeras, retorno para a banda e som do PA.', phase: 'f5-show',
    tags: ['show', 'palco'], favorite: false,
    groups: [{ type: 'cam-cinema', count: 1 }, { type: 'cam-fixa', count: 3 }, { type: 'switcher-sdi', count: 1 },
      { type: 'mesa-digital-16', count: 1 }, { type: 'mic-amb', count: 1 }, { type: 'tv-retorno', count: 2 },
      { type: 'operador', count: 1 }, { type: 'coordenador', count: 1 }]
  },
  {
    version: PRESET_VERSION, id: 'preset-futsal', name: 'Final de futsal', category: 'Esporte',
    description: 'Três câmeras, narração, torcida e replay.', phase: 'f6-futsal',
    tags: ['esporte', 'replay'], favorite: false,
    groups: [{ type: 'cam-fixa', count: 3 }, { type: 'cap-sdi', count: 1 }, { type: 'pc', count: 1 },
      { type: 'mic-sf', count: 1 }, { type: 'rx-4ch', count: 1 }, { type: 'mic-amb', count: 1 },
      { type: 'servidor-replay', count: 1 }, { type: 'operador-replay', count: 1 }]
  },
  {
    version: PRESET_VERSION, id: 'preset-telejornal', name: 'Telejornal', category: 'Televisão',
    description: 'Corte separado do encoder, GC, prompter e playback.', phase: 'f9-telejornal',
    tags: ['tv', 'encoder'], favorite: false,
    groups: [{ type: 'cam-broadcast', count: 1 }, { type: 'cam-fixa', count: 2 }, { type: 'pc', count: 1 },
      { type: 'captura-sdi-usb', count: 1 }, { type: 'pc-encoder', count: 1 }, { type: 'servidor-playback', count: 1 },
      { type: 'gerador-caracteres', count: 1 }, { type: 'teleprompter', count: 1 },
      { type: 'operador-gc', count: 1 }, { type: 'operador', count: 1 }]
  },
  {
    version: PRESET_VERSION, id: 'preset-congresso', name: 'Congresso', category: 'Corporativo',
    description: 'Auditório com slides, palestrante e transmissão enxuta.', phase: 'f1-forum',
    tags: ['congresso', 'auditório'], favorite: false,
    groups: [{ type: 'cam-fixa', count: 3 }, { type: 'switcher-hdmi-8', count: 1 }, { type: 'notebook', count: 2 },
      { type: 'mic-sf', count: 1 }, { type: 'mic-fio', count: 2 }, { type: 'mesa-digital-12', count: 1 },
      { type: 'monitor', count: 1 }, { type: 'operador', count: 1 }]
  },
  {
    version: PRESET_VERSION, id: 'preset-unidade-movel', name: 'Unidade móvel', category: 'Móvel',
    description: 'Rack com gravação, encoder e link 4G para exteriores.', phase: null,
    tags: ['móvel', '4g'], favorite: false,
    groups: [{ type: 'rack-12u', count: 1 }, { type: 'case-rack', count: 1 }, { type: 'workstation', count: 1 },
      { type: 'cap-sdi-2', count: 1 }, { type: 'cam-mirrorless-pro', count: 2 }, { type: 'nobreak', count: 1 },
      { type: 'modem-4g', count: 1 }, { type: 'gravador-sdi', count: 1 }]
  },
  {
    version: PRESET_VERSION, id: 'preset-rack', name: 'Rack de transmissão', category: 'Infraestrutura',
    description: 'Estrutura de rack, rede, energia e monitoração.', phase: null,
    tags: ['rack', 'infra'], favorite: false,
    groups: [{ type: 'rack-12u', count: 1 }, { type: 'regua-8', count: 2 }, { type: 'switch-rede-16', count: 1 },
      { type: 'encoder-hdmi', count: 1 }, { type: 'monitor-estudio', count: 1 }, { type: 'tecnico-video', count: 1 }]
  }
]);

const memory = () => {
  let data = null;
  return { getItem: (k) => (k in (data || {}) ? data[k] : null), setItem: (k, v) => { data = data || {}; data[k] = String(v); }, removeItem: (k) => { if (data) delete data[k]; } };
};
let fallbackStore = null;
function storeOf(storage) {
  if (storage && typeof storage.getItem === 'function' && typeof storage.setItem === 'function') return storage;
  if (typeof localStorage !== 'undefined' && localStorage && typeof localStorage.getItem === 'function') return localStorage;
  return fallbackStore || (fallbackStore = memory());
}

function bad(errors) { return { ok: false, preset: null, errors }; }

// Aceita somente objetos simples com chaves conhecidas; nada é avaliado/executado.
export function validatePreset(raw, catalog = CATALOG) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return bad(['Preset deve ser um objeto.']);
  const errors = [];
  for (const key of Object.keys(raw)) {
    if (!KEYS.has(key)) errors.push(`Campo não permitido: ${key}.`);
  }
  if (raw.version !== PRESET_VERSION) errors.push(`Versão incompatível: esperada ${PRESET_VERSION}.`);
  if (typeof raw.id !== 'string' || !ID_RE.test(raw.id)) errors.push('id inválido (use letras minúsculas, números e hífen).');
  if (typeof raw.name !== 'string' || raw.name.length < 2 || raw.name.length > 60) errors.push('name deve ter 2 a 60 caracteres.');
  if (raw.description != null && (typeof raw.description !== 'string' || raw.description.length > 240)) errors.push('description inválida.');
  if (raw.category != null && (typeof raw.category !== 'string' || raw.category.length > 40)) errors.push('category inválida.');
  if (raw.phase != null && typeof raw.phase !== 'string') errors.push('phase inválida.');
  if (raw.favorite != null && typeof raw.favorite !== 'boolean') errors.push('favorite deve ser booleano.');
  if (!Array.isArray(raw.tags) && raw.tags != null) errors.push('tags deve ser uma lista.');
  if (Array.isArray(raw.tags) && (raw.tags.length > 8 || raw.tags.some((t) => typeof t !== 'string' || t.length > 24))) errors.push('tags inválidas.');
  if (!Array.isArray(raw.groups) || raw.groups.length < 1 || raw.groups.length > MAX_GROUPS) {
    errors.push(`groups deve ter de 1 a ${MAX_GROUPS} itens.`);
  }
  const groups = [];
  if (Array.isArray(raw.groups)) {
    for (const g of raw.groups) {
      const entry = typeof g === 'string' ? { type: g, count: 1 } : g;
      if (!entry || typeof entry !== 'object' || Array.isArray(entry)) { errors.push('Grupo inválido.'); continue; }
      if (Object.keys(entry).some((k) => !['type', 'count'].includes(k))) errors.push('Grupo com campo não permitido.');
      const type = entry.type;
      if (typeof type !== 'string' || !catalog[type]) { errors.push(`Equipamento desconhecido: ${String(type)}.`); continue; }
      const count = entry.count ?? 1;
      if (!Number.isInteger(count) || count < 1 || count > MAX_COUNT) { errors.push(`Quantidade inválida para ${type}.`); continue; }
      groups.push({ type, count });
    }
  }
  const strings = [raw.id, raw.name, raw.description, raw.category, raw.phase, ...(Array.isArray(raw.tags) ? raw.tags : [])]
    .filter((x) => typeof x === 'string');
  if (strings.some((s) => CODE_RE.test(s))) errors.push('Texto com aparência de código foi recusado.');
  if (errors.length) return bad([...new Set(errors)]);
  return {
    ok: true, errors: [],
    preset: {
      version: PRESET_VERSION, id: raw.id, name: raw.name,
      description: textOf(raw.description), category: textOf(raw.category, 'Geral'),
      phase: raw.phase == null ? null : raw.phase,
      tags: Array.isArray(raw.tags) ? [...raw.tags] : [],
      groups, favorite: Boolean(raw.favorite)
    }
  };
}
const textOf = (v, fallback = '') => (typeof v === 'string' && v.length ? v : fallback);

function readAll(storage) {
  try {
    const raw = storeOf(storage).getItem(PRESET_STORAGE_KEY);
    const data = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(data)) return [];
    const out = [];
    for (const item of data) {
      const v = validatePreset(item);
      if (v.ok) out.push(v.preset);
    }
    return out;
  } catch { return []; }
}
function writeAll(list, storage) {
  try { storeOf(storage).setItem(PRESET_STORAGE_KEY, JSON.stringify(list)); return true; }
  catch { return false; }
}

export function listPresets({ storage } = {}) { return readAll(storage); }

export function savePreset(preset, { storage } = {}) {
  const v = validatePreset(preset);
  if (!v.ok) return { ok: false, preset: null, errors: v.errors };
  const list = readAll(storage);
  const i = list.findIndex((p) => p.id === v.preset.id);
  if (i >= 0) list[i] = v.preset; else list.push(v.preset);
  if (!writeAll(list, storage)) return { ok: false, preset: null, errors: ['Storage indisponível.'] };
  return { ok: true, preset: { ...v.preset }, errors: [] };
}

export function loadPreset(id, { storage } = {}) {
  return readAll(storage).find((p) => p.id === id) || null;
}

export function duplicatePreset(id, { storage, name } = {}) {
  const original = loadPreset(id, { storage });
  if (!original) return { ok: false, preset: null, errors: ['Preset não encontrado.'] };
  const list = readAll(storage);
  let n = 2;
  let newId = `${original.id}-copia`;
  while (list.some((p) => p.id === newId)) newId = `${original.id}-copia-${n++}`;
  const copy = { ...original, id: newId, name: String(name || `${original.name} (cópia)`).slice(0, 60), favorite: false };
  const v = validatePreset(copy);
  if (!v.ok) return { ok: false, preset: null, errors: v.errors };
  list.push(v.preset);
  if (!writeAll(list, storage)) return { ok: false, preset: null, errors: ['Storage indisponível.'] };
  return { ok: true, preset: { ...v.preset }, errors: [] };
}

export function renamePreset(id, name, { storage } = {}) {
  const original = loadPreset(id, { storage });
  if (!original) return { ok: false, preset: null, errors: ['Preset não encontrado.'] };
  return savePreset({ ...original, name }, { storage });
}

export function favoritePreset(id, { storage, favorite = true } = {}) {
  const original = loadPreset(id, { storage });
  if (!original) return { ok: false, preset: null, errors: ['Preset não encontrado.'] };
  return savePreset({ ...original, favorite: Boolean(favorite) }, { storage });
}

export function removePreset(id, { storage } = {}) {
  const list = readAll(storage).filter((p) => p.id !== id);
  return { ok: writeAll(list, storage), errors: [] };
}

// JSON canônico: somente campos do schema, na mesma ordem, sem funções.
export function exportPreset(idOrPreset, { storage } = {}) {
  const raw = typeof idOrPreset === 'string' ? loadPreset(idOrPreset, { storage }) : idOrPreset;
  if (!raw) return null;
  const v = validatePreset(raw);
  if (!v.ok) return null;
  const p = v.preset;
  return JSON.stringify({
    version: p.version, id: p.id, name: p.name, description: p.description,
    category: p.category, phase: p.phase, tags: p.tags, groups: p.groups, favorite: p.favorite
  }, null, 2);
}

export function importPreset(raw, { storage, save = true } = {}) {
  let parsed = raw;
  if (typeof raw === 'string') {
    try { parsed = JSON.parse(raw); }
    catch { return { ok: false, preset: null, errors: ['JSON inválido.'] }; }
  }
  const v = validatePreset(parsed);
  if (!v.ok) return { ok: false, preset: null, errors: v.errors };
  if (save) {
    const saved = savePreset(v.preset, { storage });
    if (!saved.ok) return saved;
  }
  return { ok: true, preset: { ...v.preset }, errors: [] };
}

// Aplica somente grupos declarados: cria devices com uids novos e nunca cabos.
export function applyPresetGroups(preset, bench, { catalog = CATALOG } = {}) {
  const v = validatePreset(preset, catalog);
  if (!v.ok) return { bench: bench ? { ...bench } : { devices: [], cables: [] }, added: [], skipped: v.errors, ok: false };
  const devices = Array.isArray(bench?.devices) ? bench.devices.map((d) => ({ ...d })) : [];
  const cables = Array.isArray(bench?.cables) ? bench.cables.map((c) => ({ ...c })) : [];
  const used = new Set(devices.map((d) => String(d.uid)));
  const added = [], skipped = [];
  for (const g of v.preset.groups) {
    if (!catalog[g.type]) { skipped.push(g.type); continue; }
    let n = 1;
    while (used.has(`${g.type}#${n}`)) n++;
    for (let i = 0; i < g.count; i++) {
      const uid = `${g.type}#${n++}`;
      used.add(uid);
      devices.push({ uid, type: g.type, x: 40 + added.length * 8, y: 40 + (added.length % 5) * 12 });
      added.push(uid);
    }
  }
  return { ok: true, bench: { ...(bench || {}), devices, cables }, added, skipped };
}
