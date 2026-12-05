// Lógica pura da página de Operação.
// Deriva as fontes reais da bancada salva, monta os comandos do diretor a partir do
// rundown da fase e pontua o corte. Sem DOM: pode ser importado pelo Node nos testes.
import { CATALOG } from '../src/data/equipment.js';
import { computeActive, missing, onAir } from '../src/engine/graph.js';

// Ordem do multiview: câmeras primeiro, depois as fontes de computador e o GC.
export const SOURCE_KINDS = ['camera', 'slides', 'playback', 'graphics', 'replay'];
export const SOURCE_KIND_LABEL = {
  camera: 'Câmera',
  slides: 'Slides',
  playback: 'Playback',
  graphics: 'GC',
  replay: 'Replay'
};
const ROLE_OF_KIND = {
  camera: 'camera',
  slides: 'slides',
  playback: 'playback',
  graphics: 'graphics',
  replay: 'replay'
};

const clamp = (n, min, max) => Math.min(max, Math.max(min, n));

// Bancada salva pelo jogo: { devices, cables } ou { state: { devices, cables }, seen, difficulty }.
// Aceita objeto ou JSON. Devolve null quando não há uma bancada reconhecível.
export function parseBench(raw) {
  if (raw == null) return null;
  let value = raw;
  if (typeof raw === 'string') {
    try { value = JSON.parse(raw); } catch { return null; }
  }
  if (value && typeof value === 'object' && value.state && typeof value.state === 'object') value = value.state;
  if (!value || !Array.isArray(value.devices)) return null;
  const devices = value.devices.filter(d => d && typeof d.uid === 'string' && typeof d.type === 'string');
  const uids = new Set(devices.map(d => d.uid));
  const cables = Array.isArray(value.cables)
    ? value.cables.filter(c => c && c.from && c.to && uids.has(c.from.uid) && uids.has(c.to.uid))
    : [];
  return { devices, cables };
}

// Mantém só equipamentos que existem no catálogo e remove UIDs repetidos (o motor usa UID como chave).
function usableState(raw, catalog) {
  const parsed = parseBench(raw);
  if (!parsed) return null;
  const seen = new Set();
  const devices = [];
  for (const d of parsed.devices) {
    if (!catalog[d.type] || seen.has(d.uid)) continue;
    seen.add(d.uid);
    devices.push(d);
  }
  const cables = parsed.cables.filter(c => seen.has(c.from.uid) && seen.has(c.to.uid));
  return { devices, cables };
}

// Fontes existentes na bancada. Não inventa nada: cada fonte vem de um equipamento real.
// available = equipamento ligado (entradas obrigatórias, como energia, atendidas pelo motor).
// live = o sinal também chega à internet pelo grafo; serve de leitura, não bloqueia a operação.
export function sourcesFromBench(bench, catalog = CATALOG) {
  const state = usableState(bench, catalog);
  if (!state || !state.devices.length) return [];
  const active = computeActive(catalog, state);
  const air = onAir(catalog, state, active);
  const counters = {};
  const sources = [];
  for (const kind of SOURCE_KINDS) {
    for (const device of state.devices) {
      const def = catalog[device.type];
      if (!def?.roles?.includes(ROLE_OF_KIND[kind])) continue;
      counters[kind] = (counters[kind] || 0) + 1;
      const n = counters[kind];
      const available = active.get(device.uid) === true;
      const label = kind === 'camera'
        ? `${SOURCE_KIND_LABEL.camera} ${n}`
        : n === 1 ? SOURCE_KIND_LABEL[kind] : `${SOURCE_KIND_LABEL[kind]} ${n}`;
      sources.push({
        id: `${kind}:${device.uid}`,
        label,
        kind,
        deviceUid: device.uid,
        deviceType: device.type,
        deviceName: def.name || device.type,
        available,
        live: air.has(device.uid),
        reason: available ? '' : (missing(catalog, state, device.uid, active)[0] || 'Sem sinal')
      });
    }
  }
  return sources;
}

// Normaliza acentos para comparar o texto do rundown sem depender da grafia.
const fold = (text) => String(text || '')
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .toLowerCase();

const KIND_WORDS = {
  graphics: ['gc', 'gerador de caracteres', 'tarja', 'placar', 'caracteres', 'nome e cargo', 'nome e partido'],
  replay: ['replay', 'slow motion', 'melhores lances', 'lance'],
  slides: ['slides', 'slide', 'letras', 'projecao', 'textos biblicos', 'avisos', 'legenda', 'legendas', 'powerpoint'],
  playback: ['playback', 'vinheta', 'video', 'cartela', 'materia', 'vt', 'contagem', 'institucional', 'patrocinador', 'abertura', 'encerramento'],
  camera: ['camera', 'cameras', 'plano', 'close', 'enquadramento', 'plateia', 'publico', 'palco', 'palestrante',
    'apresentador', 'convidado', 'pastor', 'banda', 'quadra', 'corta', 'corte']
};
const KIND_WEIGHT = { graphics: 5, replay: 5, slides: 4, playback: 3, camera: 2 };
const KIND_PRIORITY = ['graphics', 'replay', 'slides', 'playback', 'camera'];

// Classifica uma linha do rundown no tipo de fonte que o diretor deve chamar.
// Título pesa o dobro da descrição. Sem palavra-chave, o padrão é câmera.
function cueKind(title, description) {
  const t = fold(title), d = fold(description);
  const score = {};
  for (const kind of KIND_PRIORITY) {
    for (const word of KIND_WORDS[kind]) {
      if (t.includes(word)) score[kind] = (score[kind] || 0) + KIND_WEIGHT[kind] * 2;
      if (d.includes(word)) score[kind] = (score[kind] || 0) + KIND_WEIGHT[kind];
    }
  }
  let best = 'camera', value = 0;
  for (const kind of KIND_PRIORITY) {
    if ((score[kind] || 0) > value) { best = kind; value = score[kind]; }
  }
  return best;
}

// "19:05" no relógio do evento. Devolve segundos desde a meia-noite (ou null).
export function rundownSeconds(time) {
  const match = /^(\d{1,2}):(\d{2})$/.exec(String(time || '').trim());
  return match ? Number(match[1]) * 3600 + Number(match[2]) * 60 : null;
}

// Comandos do diretor a partir do rundown da fase. Só entram fontes que existem e estão
// disponíveis na montagem. Linhas sem a fonte correspondente são ignoradas, nunca inventadas.
export function commandsFromRundown(phase, sources = []) {
  const rundown = Array.isArray(phase?.rundown) ? phase.rundown : [];
  const available = (Array.isArray(sources) ? sources : []).filter(s => s && s.available);
  if (!rundown.length || !available.length) return [];

  const cursors = {};
  const pick = (kind, explicit) => {
    const list = available.filter(s => s.kind === kind);
    if (!list.length) return null;
    if (explicit != null) {
      const exact = list[clamp(explicit, 0, list.length - 1)];
      if (exact) return exact;
    }
    const i = (cursors[kind] || 0) % list.length;
    cursors[kind] = i + 1;
    return list[i];
  };

  const commands = [];
  for (const item of rundown) {
    if (!Array.isArray(item) || !item.length) continue;
    const [time = '', title = '', description = ''] = item;
    const kind = cueKind(title, description);
    if (kind === 'camera') {
      const text = fold(`${title} ${description}`);
      const plural = /(\d+)\s+cameras?\b/.exec(text);
      const explicit = /\bcamera\s+(\d+)\b/.exec(text);
      const cameras = available.filter(s => s.kind === 'camera');
      const count = plural
        ? clamp(Number(plural[1]) || 1, 1, Math.min(4, cameras.length || 1))
        : 1;
      const explicitIndex = !plural && explicit ? Number(explicit[1]) - 1 : undefined;
      for (let i = 0; i < count; i += 1) {
        const source = pick('camera', explicitIndex);
        if (!source) break;
        commands.push({
          id: `cmd-${commands.length + 1}`,
          time,
          at: rundownSeconds(time),
          kind,
          sourceId: source.id,
          label: source.label,
          title: String(title || ''),
          text: String(description || '')
        });
      }
      continue;
    }
    const source = pick(kind);
    if (!source) continue;
    commands.push({
      id: `cmd-${commands.length + 1}`,
      time,
      at: rundownSeconds(time),
      kind,
      sourceId: source.id,
      label: source.label,
      title: String(title || ''),
      text: String(description || '')
    });
  }
  return commands;
}

// Estado editável da operação. Começa no preto, com a primeira fonte disponível no preview.
export function createOperation({ sources = [], commands = [], program = null, preview } = {}) {
  const list = (Array.isArray(sources) ? sources : []).map(s => ({ ...s }));
  const cmds = (Array.isArray(commands) ? commands : []).map((c, i) => ({
    ...c,
    id: c.id || `cmd-${i + 1}`,
    status: 'pending'
  }));
  const byId = (id) => list.find(s => s.id === id);
  const first = list.find(s => s.available)?.id ?? null;
  const chosenPreview = preview === undefined
    ? first
    : (byId(preview)?.available ? preview : first);
  return {
    sources: list,
    commands: cmds,
    index: 0,
    program: program && byId(program) ? program : null,
    preview: chosenPreview,
    hits: 0,
    errors: 0,
    finished: cmds.length === 0,
    log: []
  };
}

export const currentCommand = (operation) =>
  operation && !operation.finished ? operation.commands[operation.index] || null : null;

// Seleciona uma fonte no preview. Fonte inexistente ou sem sinal não pode ser escolhida.
export function setPreview(operation, sourceId) {
  if (!operation) return false;
  const source = operation.sources.find(s => s.id === sourceId);
  if (!source || !source.available) return false;
  operation.preview = sourceId;
  return true;
}

// CUT: leva o preview ao program e devolve o antigo program ao preview (como uma mesa real).
export function cut(operation) {
  if (!operation) return false;
  const source = operation.sources.find(s => s.id === operation.preview);
  if (!source || !source.available) return false;
  const previous = operation.program;
  operation.program = source.id;
  const back = operation.sources.find(s => s.id === previous);
  operation.preview = back && back.available ? previous : null;
  return true;
}

export const take = cut;

// Avalia o comando atual: acerto se a fonte pedida está no program neste momento.
// Avança a fila mesmo no erro, para o diretor seguir o roteiro.
export function applyCommand(operation) {
  if (!operation) return operation;
  const command = operation.commands[operation.index];
  if (!command) { operation.finished = true; return operation; }
  const ok = Boolean(command.sourceId) && operation.program === command.sourceId;
  command.status = ok ? 'hit' : 'error';
  if (ok) operation.hits += 1;
  else operation.errors += 1;
  operation.log.push({
    id: command.id,
    status: command.status,
    label: command.label,
    kind: command.kind,
    time: command.time,
    expected: command.sourceId,
    program: operation.program
  });
  operation.index += 1;
  if (operation.index >= operation.commands.length) operation.finished = true;
  return operation;
}

// Placar da operação. Separado da montagem: não mexe em estrelas, XP, dinheiro nem carreira.
export function operationResult(operation) {
  const total = operation?.commands?.length || 0;
  const hits = operation?.hits || 0;
  const errors = operation?.errors || 0;
  const resolved = hits + errors;
  const accuracy = resolved ? Math.round((hits / resolved) * 100) : 0;
  return {
    hits,
    errors,
    total,
    resolved,
    pending: Math.max(0, total - resolved),
    accuracy,
    finished: Boolean(operation?.finished) || (total > 0 && resolved >= total)
  };
}
