// EstaÃ§Ãµes de operaÃ§Ã£o: contrato Ãºnico de sessÃ£o, fonte, relÃ³gio, evento, comando e tally.
// Camada pura (sem DOM na importaÃ§Ã£o): o Node testa aqui e a pÃ¡gina em operacao/estacoes.html
// apenas liga estes estados ao DOM. Tudo o que Ã© derivado da bancada reusa operacao-core.js.
import { CATALOG } from './equipment.js';
import { computeActive } from '../engine/graph.js';
import {
  benchSetup,
  commandsFromRundown,
  createOperation,
  currentCommand,
  setPreview,
  cut,
  applyCommand,
  operationResult,
  audioStatus,
  setFader,
  setMaster,
  toggleMute,
  setGc,
  toggleGc,
  markReplay,
  returnFromReplay,
  ptzFor,
  setPtz
} from './operacao-core.js';

const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
const num = (v, fallback = 0) => (Number.isFinite(Number(v)) ? Number(v) : fallback);

let sessionCounter = 0;
const newId = (prefix) => `${prefix}-${(++sessionCounter).toString(36)}-${Date.now().toString(36)}`;

/* ---------- nÃ­veis progressivos (1â€“6) ---------- */
// A dificuldade NÃƒO Ã© sÃ³ tempo: cada nÃ­vel acrescenta estaÃ§Ãµes, ferramentas, fontes,
// carga de informaÃ§Ã£o, falhas e coordenaÃ§Ã£o. A cena de cada nÃ­vel define o que Ã© "correto"
// no ar (GC, enquadramento e continuidade), para a avaliaÃ§Ã£o nÃ£o depender de sorte.
export const LEVELS = [
  {
    level: 1, id: 'iniciacao', name: 'IniciaÃ§Ã£o',
    summary: 'SÃ³ preview e CUT com duas cÃ¢meras. Sem falhas e sem recursos extras.',
    stations: ['cortar'],
    tools: ['preview', 'cut', 'tally-local'],
    sources: ['camera'],
    difficulty: { cueMs: [10000, 12000], faults: 0, infoFields: 0, coordination: 0, redundancy: 0 },
    scenario: { gc: { template: 'lowerThird', fields: {} }, framing: { pan: 0, tilt: 0, zoom: 1 } }
  },
  {
    level: 2, id: 'operador', name: 'Operador',
    summary: 'Entra o replay do Ãºltimo corte e a leitura do rundown.',
    stations: ['cortar', 'replay'],
    tools: ['preview', 'cut', 'replay', 'tally-local'],
    sources: ['camera', 'playback'],
    difficulty: { cueMs: [8500, 11000], faults: 0, infoFields: 1, coordination: 0, redundancy: 0 },
    scenario: { gc: { template: 'cartela', fields: { title: 'Abertura' } }, framing: { pan: 0, tilt: 0, zoom: 1 } }
  },
  {
    level: 3, id: 'intermediario', name: 'IntermediÃ¡rio',
    summary: 'GC e Ã¡udio: nome/cargo no ar, fader, mute e a primeira falha (Ã¡udio ausente).',
    stations: ['cortar', 'replay', 'gc', 'audio'],
    tools: ['preview', 'cut', 'replay', 'gc-lowerThird', 'fader', 'mute', 'tally-local'],
    sources: ['camera', 'playback', 'slides', 'mic'],
    difficulty: { cueMs: [7000, 10000], faults: 1, infoFields: 2, coordination: 0, redundancy: 0 },
    scenario: {
      gc: { template: 'lowerThird', fields: { name: 'Marina Costa', role: 'Apresentadora' }, watch: 'name' },
      framing: { pan: 0, tilt: 0, zoom: 1 }
    }
  },
  {
    level: 4, id: 'profissional', name: 'Profissional',
    summary: 'PTZ, streaming e mesa com solo/aux; duas falhas de sistema e patrocÃ­nio no GC.',
    stations: ['cortar', 'replay', 'gc', 'audio', 'streaming', 'ptz'],
    tools: ['preview', 'cut', 'replay', 'gc-all', 'fader', 'mute', 'solo', 'aux', 'presets',
      'stream-config', 'ptz', 'tally-local'],
    sources: ['camera', 'playback', 'slides', 'mic', 'camera-ptz', 'encoder'],
    difficulty: { cueMs: [6000, 9000], faults: 2, infoFields: 3, coordination: 1, redundancy: 0 },
    scenario: {
      gc: { template: 'patrocinador', fields: { brand: 'OnAir', message: 'Apoio oficial' }, watch: 'brand' },
      framing: { pan: 25, tilt: -10, zoom: 2 }, faults: ['dropped', 'congestion']
    }
  },
  {
    level: 5, id: 'broadcast', name: 'Broadcast',
    summary: 'Todas as estaÃ§Ãµes, central de tally, gravaÃ§Ã£o, link de backup e trÃªs falhas.',
    stations: ['cortar', 'replay', 'gc', 'audio', 'streaming', 'ptz', 'diretor'],
    tools: ['preview', 'cut', 'replay', 'gc-all', 'fader', 'mute', 'solo', 'aux', 'presets',
      'stream-config', 'recording', 'backup', 'ptz', 'tally-official', 'director'],
    sources: ['camera', 'playback', 'slides', 'mic', 'camera-ptz', 'encoder', 'recorder'],
    difficulty: { cueMs: [5000, 8000], faults: 3, infoFields: 4, coordination: 2, redundancy: 1 },
    scenario: {
      gc: { template: 'placar', fields: { home: 'Casa', away: 'Visitante', score: '2 x 1' }, watch: 'score' },
      framing: { pan: 35, tilt: 15, zoom: 3 }, faults: ['internet', 'encoder', 'audio-missing']
    }
  },
  {
    level: 6, id: 'direcao', name: 'DireÃ§Ã£o',
    summary: 'Programa completo: quatro falhas, continuidade e coordenaÃ§Ã£o entre estaÃ§Ãµes.',
    stations: ['cortar', 'replay', 'gc', 'audio', 'streaming', 'ptz', 'diretor'],
    tools: ['preview', 'cut', 'replay', 'gc-all', 'fader', 'mute', 'solo', 'aux', 'presets',
      'stream-config', 'recording', 'backup', 'ptz', 'tally-official', 'director', 'continuity'],
    sources: ['camera', 'playback', 'slides', 'mic', 'camera-ptz', 'encoder', 'recorder'],
    difficulty: { cueMs: [4000, 7000], faults: 4, infoFields: 5, coordination: 3, redundancy: 2 },
    scenario: {
      gc: { template: 'tabela', fields: { title: 'ClassificaÃ§Ã£o', rows: '1Âºtime 6pts' }, watch: 'rows' },
      framing: { pan: -30, tilt: 20, zoom: 4 }, faults: ['dropped', 'internet', 'encoder', 'continuity']
    }
  }
];

export const LEVEL_IDS = LEVELS.map((level) => level.id);

export const STATIONS = [
  { id: 'cortar', label: 'Cortar', hint: 'Preview, program, CUT/TAKE e tally.' },
  { id: 'replay', label: 'Replay', hint: 'Marca o Ãºltimo corte, toca e volta ao programa.' },
  { id: 'gc', label: 'GC', hint: 'Tarjas, cartela, placar, cronÃ´metro, tabela e patrocinador.' },
  { id: 'audio', label: 'Ãudio', hint: 'Canais derivados, fader, mute, solo, aux e medidores.' },
  { id: 'streaming', label: 'Streaming', hint: 'ConfiguraÃ§Ã£o simulada, falhas e recuperaÃ§Ã£o do sinal.' },
  { id: 'ptz', label: 'PTZ', hint: 'Pan, tilt, zoom, foco, presets, tally e enquadramento.' },
  { id: 'diretor', label: 'Diretor', hint: 'Comandos, coordenaÃ§Ã£o, falhas e continuidade.' }
];
export const STATION_IDS = STATIONS.map((station) => station.id);

export function levelConfig(level = 1) {
  const wanted = clamp(Math.round(num(level, 1)), 1, 6);
  return LEVELS.find((item) => item.level === wanted) || LEVELS[0];
}

export function unlockedStations(level = 1) {
  return [...levelConfig(level).stations];
}

export function stationUnlocked(level, stationId) {
  return unlockedStations(level).includes(stationId);
}

export function isToolUnlocked(level, tool) {
  return levelConfig(level).tools.includes(tool);
}

/* ---------- contrato da sessÃ£o ---------- */
// Uma sessÃ£o Ã© o objeto compartilhado por todas as estaÃ§Ãµes. Nenhuma estaÃ§Ã£o cria
// seu prÃ³prio relÃ³gio ou sua prÃ³pria lista de fontes: tudo vem daqui e de operacao-core.
export const SESSION_CONTRACT = Object.freeze([
  'id', 'contract', 'level', 'station', 'stations', 'clock', 'sources', 'commands',
  'operation', 'events', 'tally', 'gc', 'audio', 'stream', 'ptz', 'director'
]);

export function createStationSession({
  bench = null,
  phase = null,
  phaseId = 'f1-forum',
  level = 1,
  station = null,
  catalog = CATALOG
} = {}) {
  const cfg = levelConfig(level);
  const setup = benchSetup(bench, catalog);
  const sources = setup.sources;
  const commands = commandsFromRundown(phase, sources);
  const operation = createOperation({ sources, commands, ...setup });
  const activeStation = cfg.stations.includes(station) ? station : cfg.stations[0];
  const encoder = deriveBenchDevice(bench, catalog, ['encoder']);
  const recorder = deriveBenchDevice(bench, catalog, ['recorder']);
  const backup = deriveBenchDevice(bench, catalog, ['internet'], (device) =>
    device.type !== 'local-internet');

  const session = {
    id: newId('ses'),
    contract: 'onair.operation.stations/1',
    level: cfg.level,
    levelId: cfg.id,
    stations: [...cfg.stations],
    station: activeStation,
    phaseId,
    phaseTitle: phase?.title || '',
    setup,
    sources,
    commands,
    operation,
    bench,
    catalog,
    clock: { elapsed: 0, running: false, startedAt: null },
    events: [],
    eventSeq: 0,
    tally: {
      mode: setup.tally?.official ? 'oficial' : 'local',
      deviceName: setup.tally?.deviceName || '',
      program: null
    },
    gc: {
      available: Boolean(setup.gc?.available),
      template: cfg.scenario.gc.template,
      fields: { ...cfg.scenario.gc.fields },
      preview: null,
      program: null,
      onAir: false,
      history: [],
      issues: [],
      expected: { ...cfg.scenario.gc }
    },
    audio: {
      overlay: {},
      engine: 'none',
      enabled: false,
      effectiveAudio: false,
      ctx: null,
      nodes: null,
      masterNode: null,
      auxNode: null
    },
    stream: {
      config: {
        sourceId: sources.find((source) => source.available)?.id || null,
        resolution: '1080p',
        fps: 30,
        bitrate: 4500,
        codec: 'H.264',
        destination: 'Plataforma de vÃ­deo',
        recording: Boolean(recorder),
        backup: Boolean(backup)
      },
      devices: { encoder, recorder, backup },
      faults: [],
      droppedFrames: 0,
      recovered: [],
      backupActive: false,
      health: null
    },
    ptz: { state: {}, presets: {}, lastCommand: null },
    director: { cue: null, injected: [], continuityBreaks: 0, coordination: cfg.difficulty.coordination },
    result: null
  };
  emit(session, 'session:created', { level: session.level, station: session.station });
  streamHealth(session);
  return session;
}

function deriveBenchDevice(bench, catalog, roles, extra = () => true) {
  const state = bench && typeof bench === 'object'
    ? (bench.state && typeof bench.state === 'object' ? bench.state : bench)
    : null;
  if (!state || !Array.isArray(state.devices)) return null;
  const parsed = parseDevices(state, catalog);
  const active = computeActive(catalog, parsed);
  const device = parsed.devices.find((item) =>
    roles.some((role) => catalog[item.type]?.roles?.includes(role)) &&
    active.get(item.uid) === true && extra(item));
  if (!device) return null;
  return { uid: device.uid, name: catalog[device.type].name || device.type, type: device.type };
}

function parseDevices(state, catalog) {
  const seen = new Set();
  const devices = [];
  for (const device of state.devices) {
    if (!device || typeof device.uid !== 'string' || !catalog[device.type] || seen.has(device.uid)) continue;
    seen.add(device.uid);
    devices.push(device);
  }
  const cables = (Array.isArray(state.cables) ? state.cables : []).filter((cable) =>
    cable && cable.from && cable.to && seen.has(cable.from.uid) && seen.has(cable.to.uid));
  return { devices, cables };
}

export function emit(session, type, payload = {}) {
  if (!session || !Array.isArray(session.events)) return null;
  const event = {
    seq: ++session.eventSeq,
    at: Math.round(session.clock?.elapsed || 0),
    station: session.station || null,
    type,
    ...payload
  };
  session.events.push(event);
  if (session.events.length > 400) session.events.splice(0, session.events.length - 400);
  return event;
}

/* ---------- relÃ³gio compartilhado ---------- */
export function startClock(session) {
  if (!session) return false;
  session.clock.running = true;
  if (session.clock.startedAt == null) session.clock.startedAt = Date.now();
  emit(session, 'clock:start');
  return true;
}

export function pauseClock(session) {
  if (!session?.clock.running) return false;
  session.clock.running = false;
  emit(session, 'clock:pause');
  return true;
}

// AvanÃ§a todas as estaÃ§Ãµes com o mesmo relÃ³gio: GC cronÃ´metro, quadros perdidos do
// streaming e medidores passam a ler o mesmo instante.
export function tick(session, deltaMs = 0) {
  if (!session?.clock.running) return session?.clock?.elapsed || 0;
  session.clock.elapsed += Math.max(0, num(deltaMs, 0));
  if (session.gc.template === 'cronometro' && session.gc.onAir) {
    const seconds = String(Math.floor(session.clock.elapsed / 1000));
    session.gc.fields.seconds = seconds;
    if (session.gc.program) session.gc.program.fields.seconds = seconds;
    if (session.gc.preview) session.gc.preview.fields.seconds = seconds;
  }
  if (session.stream.faults.includes('dropped')) {
    session.stream.droppedFrames += Math.max(1, Math.round(num(deltaMs, 0) / 100));
  }
  streamHealth(session);
  return session.clock.elapsed;
}

/* ---------- despacho de eventos ---------- */
// Toda aÃ§Ã£o passa por aqui: a estaÃ§Ã£o ativa fica registrada no evento e as liberaÃ§Ãµes
// do nÃ­vel sÃ£o respeitadas mesmo quando o DOM manda um comando "escondido".
export function dispatch(session, event = {}) {
  if (!session || !event || typeof event.type !== 'string') return { ok: false, reason: 'Evento invÃ¡lido' };
  const type = event.type;
  const required = {
    'station:switch': null,
    'preview:set': 'cortar', cut: 'cortar', take: 'cortar',
    'replay:mark': 'replay', 'replay:return': 'replay',
    'gc:template': 'gc', 'gc:field': 'gc', 'gc:in': 'gc', 'gc:out': 'gc', 'gc:audit': 'gc',
    'audio:fader': 'audio', 'audio:mute': 'audio', 'audio:solo': 'audio',
    'audio:gain': 'audio', 'audio:master': 'audio', 'audio:aux': 'audio', 'audio:engine': 'audio',
    'stream:config': 'streaming', 'stream:fault': 'streaming', 'stream:recover': 'streaming',
    'ptz:command': 'ptz', 'ptz:preset': 'ptz', 'ptz:audit': 'ptz',
    'director:cue': 'diretor', 'director:fault': 'diretor', 'director:apply': 'diretor'
  }[type];
  if (required && !stationUnlocked(session.level, required)) {
    return { ok: false, reason: `EstaÃ§Ã£o ${required} nÃ£o liberada no nÃ­vel ${session.level}` };
  }
  if (required && session.station !== required) {
    // A sessÃ£o Ã© compartilhada: trocar para a estaÃ§Ã£o dona do comando Ã© explÃ­cito e auditÃ¡vel.
    session.station = required;
    emit(session, 'station:switch', { station: required, automatic: true });
  }

  let result;
  switch (type) {
    case 'station:switch': {
      const target = String(event.station || '');
      if (!STATION_IDS.includes(target)) result = { ok: false, reason: 'EstaÃ§Ã£o desconhecida' };
      else if (!stationUnlocked(session.level, target)) result = { ok: false, reason: `EstaÃ§Ã£o ${target} bloqueada neste nÃ­vel` };
      else { session.station = target; result = { ok: true, station: target }; }
      break;
    }
    case 'preview:set': result = { ok: setPreview(session.operation, event.sourceId) }; break;
    case 'cut':
    case 'take': result = performCut(session, type); break;
    case 'replay:mark': result = { ok: markReplay(session.operation) }; break;
    case 'replay:return': result = { ok: returnFromReplay(session.operation) }; break;
    case 'gc:template': result = setGcTemplate(session, event.template); break;
    case 'gc:field': result = setGcField(session, event.field, event.value); break;
    case 'gc:in': result = gcTakeIn(session); break;
    case 'gc:out': result = gcTakeOut(session); break;
    case 'gc:audit': result = gcAudit(session); break;
    case 'audio:fader': result = changeFader(session, event.channelId, event.value); break;
    case 'audio:mute': result = toggleChannelMute(session, event.channelId); break;
    case 'audio:solo': result = toggleChannelSolo(session, event.channelId); break;
    case 'audio:master': result = changeMaster(session, event.value); break;
    case 'audio:aux': result = changeAux(session, event.channelId, event.value); break;
    case 'audio:gain': result = changeGain(session, event.channelId, event.value); break;
    case 'audio:engine': result = setAudioEngineFlag(session, event.enabled); break;
    case 'stream:config': result = configureStream(session, event.patch || {}); break;
    case 'stream:fault': result = injectStreamFault(session, event.fault); break;
    case 'stream:recover': result = recoverStream(session, event.action); break;
    case 'ptz:command': result = ptzCommand(session, event.sourceId, event.patch || {}); break;
    case 'ptz:preset': result = ptzPreset(session, event.sourceId, event.preset, event.action); break;
    case 'ptz:audit': result = ptzFraming(session, event.sourceId || session.ptz.lastCommand, event.target); break;
    case 'director:cue': result = directorCue(session, event.commandId); break;
    case 'director:fault': result = directorFault(session, event.fault); break;
    case 'director:apply': result = { ok: Boolean(applyCommand(session.operation)) }; break;
    default: result = { ok: false, reason: `Evento ${type} desconhecido` };
  }
  const entry = emit(session, type, {
    ok: Boolean(result.ok),
    reason: result.reason || '',
    station: session.station,
    at: session.clock.elapsed
  });
  if (result && typeof result === 'object') result.seq = entry?.seq ?? null;
  syncWebAudio(session);
  streamHealth(session);
  return result;
}

function performCut(session, mode) {
  if (!cut(session.operation)) return { ok: false, reason: 'Selecione uma fonte disponÃ­vel no preview' };
  const program = session.operation.program;
  session.tally.program = program;
  if (session.director.cue && !session.operation.finished) {
    applyCommand(session.operation);
    session.director.cue = null;
  }
  return { ok: true, mode, program };
}

/* ---------- GC: modelos, entrada/saÃ­da e auditoria ---------- */
export const GC_TEMPLATES = [
  { id: 'lowerThird', label: 'Lower third', fields: ['name', 'role'], required: ['name'] },
  { id: 'cartela', label: 'Cartela', fields: ['title', 'subtitle'], required: ['title'] },
  { id: 'placar', label: 'Placar', fields: ['home', 'away', 'score'], required: ['score'] },
  { id: 'cronometro', label: 'CronÃ´metro', fields: ['label', 'seconds'], required: ['label'] },
  { id: 'tabela', label: 'Tabela', fields: ['title', 'rows'], required: ['rows'] },
  { id: 'patrocinador', label: 'Patrocinador', fields: ['brand', 'message'], required: ['brand'] }
];

export const GC_FIELD_LABEL = {
  name: 'Nome', role: 'FunÃ§Ã£o', title: 'TÃ­tulo', subtitle: 'SubtÃ­tulo',
  home: 'Casa', away: 'Visitante', score: 'Placar', label: 'Legenda',
  seconds: 'Segundos', rows: 'Linhas', brand: 'Patrocinador', message: 'Mensagem'
};

export function gcTemplate(templateId) {
  return GC_TEMPLATES.find((item) => item.id === templateId) || null;
}

export function gcCanUseTemplate(level, templateId) {
  const tools = levelConfig(level).tools;
  return tools.includes('gc-all') || tools.includes(`gc-${templateId}`);
}

export function setGcTemplate(session, templateId) {
  if (!session?.gc?.available) return { ok: false, reason: 'Sem gerador de caracteres ativo na bancada' };
  const template = gcTemplate(templateId);
  if (!template) return { ok: false, reason: 'Modelo de GC desconhecido' };
  if (!gcCanUseTemplate(session.level, templateId)) return { ok: false, reason: 'Modelo nÃ£o liberado neste nÃ­vel' };
  const fields = {};
  for (const field of template.fields) fields[field] = session.gc.fields[field] ?? '';
  session.gc.template = templateId;
  session.gc.fields = fields;
  session.gc.preview = { template: templateId, fields: { ...fields } };
  return { ok: true, template: templateId };
}

export function setGcField(session, field, value) {
  if (!session?.gc) return { ok: false, reason: 'GC indisponÃ­vel' };
  const template = gcTemplate(session.gc.template);
  if (!template?.fields?.includes(field)) {
    return { ok: false, reason: `Campo ${field} nÃ£o existe no modelo` };
  }
  session.gc.fields[field] = String(value ?? '').slice(0, 80);
  session.gc.preview = { template: session.gc.template, fields: { ...session.gc.fields } };
  // MantÃ©m o gerador da operaÃ§Ã£o sincronizado para o legado (pgmGcOverlay) continuar vÃ¡lido.
  setGc(session.operation, {
    name: session.gc.fields.name || session.gc.fields.title || session.gc.fields.brand || '',
    role: session.gc.fields.role || session.gc.fields.subtitle || session.gc.fields.message || ''
  });
  return { ok: true, field, value: session.gc.fields[field] };
}

export function gcTakeIn(session) {
  if (!session?.gc?.available) return { ok: false, reason: 'Sem gerador de caracteres ativo' };
  const template = gcTemplate(session.gc.template);
  if (!template || !gcCanUseTemplate(session.level, template.id)) {
    return { ok: false, reason: 'Modelo de GC nÃ£o liberado' };
  }
  const missing = template.required.find((field) => !String(session.gc.fields[field] || '').trim());
  if (missing) return { ok: false, reason: `Preencha ${GC_FIELD_LABEL[missing] || missing}` };
  const snapshot = { template: template.id, fields: { ...session.gc.fields }, at: session.clock.elapsed };
  session.gc.preview = snapshot;
  session.gc.program = snapshot;
  session.gc.onAir = true;
  session.gc.history.push(snapshot);
  if (session.gc.history.length > 50) session.gc.history.shift();
  toggleGc(session.operation, true);
  return { ok: true, snapshot };
}

export function gcTakeOut(session) {
  if (!session?.gc) return { ok: false, reason: 'GC indisponÃ­vel' };
  session.gc.onAir = false;
  session.gc.program = null;
  toggleGc(session.operation, false);
  return { ok: true };
}

// InformaÃ§Ã£o incorreta no ar: compara o que estÃ¡ no PROGRAM com o briefing do nÃ­vel.
// TambÃ©m acusa saÃ­da sem entrada e modelo divergente do pedido pelo diretor.
export function gcAudit(session) {
  if (!session?.gc) return { ok: false, issues: [], reason: 'GC indisponÃ­vel' };
  const expected = session.gc.expected || {};
  const actual = session.gc.program;
  const issues = [];
  if (!session.gc.onAir || !actual) issues.push({ field: 'ar', reason: 'GC nÃ£o estÃ¡ no ar' });
  if (actual && expected.template && actual.template !== expected.template) {
    issues.push({ field: 'template', expected: expected.template, actual: actual.template });
  }
  for (const [field, value] of Object.entries(expected.fields || {})) {
    if (!actual) break;
    const got = String(actual.fields?.[field] ?? '');
    if (got.trim().toLowerCase() !== String(value).trim().toLowerCase()) {
      issues.push({ field, expected: value, actual: got });
    }
  }
  if (expected.watch && actual) {
    const watched = issues.find((issue) => issue.field === expected.watch);
    if (watched) watched.critical = true;
  }
  session.gc.issues = issues;
  return { ok: issues.length === 0, issues, onAir: Boolean(session.gc.onAir) };
}

export function gcIncorrectOnAir(session) {
  return Boolean(session?.gc?.onAir && session.gc.issues?.length);
}

/* ---------- Ã¡udio: canais derivados + Web Audio efetivo ---------- */
export function channelOverlay(session, channelId) {
  if (!session?.audio) return null;
  if (!session.audio.overlay[channelId]) {
    session.audio.overlay[channelId] = { gain: 1, solo: false, aux: 0 };
  }
  return session.audio.overlay[channelId];
}

export function audioState(session) {
  const base = audioStatus(session?.operation);
  const audio = session?.operation?.audio;
  const overlay = session?.audio?.overlay || {};
  const soloActive = Object.values(overlay).some((item) => item.solo);
  const master = num(audio?.master, 80);
  const channels = (audio?.channels || []).map((channel) => {
    const extra = overlay[channel.id] || { gain: 1, solo: false, aux: 0 };
    const gain = clamp(num(extra.gain, 1), 0, 2);
    const solo = Boolean(extra.solo);
    const audible = !channel.mute && channel.level > 0 && (!soloActive || solo) && master > 0;
    const meter = audible ? clamp(Math.round(channel.level * gain * master / 100), 0, 100) : 0;
    const aux = clamp(num(extra.aux, 0), 0, 100);
    return {
      ...channel,
      gain,
      solo,
      aux,
      meter,
      auxMeter: audible ? clamp(Math.round(aux * master / 100), 0, 100) : 0
    };
  });
  const micLevel = Math.max(0, ...channels.filter((c) => c.kind === 'mic').map((c) => c.meter));
  const musicMeter = Math.max(0, ...channels.filter((c) => c.kind === 'music').map((c) => c.meter));
  const onAir = Boolean(base.ready && base.onAir && micLevel > 0);
  return {
    ready: base.ready,
    onAir,
    level: onAir ? clamp(Math.round(micLevel + musicMeter * 0.35), 0, 100) : 0,
    reason: onAir ? '' : (soloActive && !channels.some((c) => c.kind === 'mic' && c.solo)
      ? 'Solo sem microfone aberto' : base.reason || 'Ãudio fora do ar'),
    master,
    channels,
    soloActive,
    engine: session?.audio?.engine || 'none',
    enabled: Boolean(session?.audio?.enabled),
    // SÃ³ Ã© efetivo quando o Web Audio estÃ¡ ligado E hÃ¡ caminho de mic no ar.
    effectiveAudio: Boolean(session?.audio?.engine === 'webaudio' && session?.audio?.enabled && onAir)
  };
}

export function changeFader(session, channelId, value) {
  if (!setFader(session?.operation, channelId, value)) return { ok: false, reason: 'Canal inexistente' };
  syncWebAudio(session);
  return { ok: true, channelId, level: num(value, 0) };
}

export function toggleChannelMute(session, channelId) {
  const mute = toggleMute(session?.operation, channelId);
  if (mute == null) return { ok: false, reason: 'Canal inexistente' };
  syncWebAudio(session);
  return { ok: true, channelId, mute };
}

export function toggleChannelSolo(session, channelId) {
  const extra = channelOverlay(session, channelId);
  if (!extra || !session.operation?.audio?.channels?.some((c) => c.id === channelId)) {
    return { ok: false, reason: 'Canal inexistente' };
  }
  extra.solo = !extra.solo;
  syncWebAudio(session);
  return { ok: true, channelId, solo: extra.solo };
}

export function changeMaster(session, value) {
  if (!setMaster(session?.operation, value)) return { ok: false, reason: 'Ãudio indisponÃ­vel' };
  syncWebAudio(session);
  return { ok: true, master: num(value, 0) };
}

export function changeGain(session, channelId, value) {
  const extra = channelOverlay(session, channelId);
  if (!extra || !session.operation?.audio?.channels?.some((c) => c.id === channelId)) {
    return { ok: false, reason: 'Canal inexistente' };
  }
  extra.gain = clamp(num(value, 1), 0, 2);
  syncWebAudio(session);
  return { ok: true, channelId, gain: extra.gain };
}

export function changeAux(session, channelId, value) {
  const extra = channelOverlay(session, channelId);
  if (!extra || !session.operation?.audio?.channels?.some((c) => c.id === channelId)) {
    return { ok: false, reason: 'Canal inexistente' };
  }
  extra.aux = clamp(num(value, 0), 0, 100);
  syncWebAudio(session);
  return { ok: true, channelId, aux: extra.aux };
}

// Web Audio: fonte gerada simples (oscilador por canal) com ganho por fader/mute/solo,
// barramento master e aux. Nada Ã© tocado atÃ© `enabled`, por causa da polÃ­tica de autoplay.
// Um construtor injetado permite testar a ligaÃ§Ã£o dos nÃ³s no Node sem navegador.
export function attachWebAudio(session, AudioCtor) {
  if (!session?.audio) return { ok: false, reason: 'SessÃ£o invÃ¡lida' };
  if (session.audio.engine === 'webaudio') return { ok: true, already: true };
  if (typeof AudioCtor !== 'function') return { ok: false, reason: 'Web Audio API indisponÃ­vel' };
  const ctx = new AudioCtor();
  const masterNode = ctx.createGain();
  masterNode.gain.value = 0;
  masterNode.connect(ctx.destination);
  const auxNode = ctx.createGain();
  auxNode.gain.value = 0;
  auxNode.connect(ctx.destination);
  const nodes = {};
  const channels = session.operation?.audio?.channels || [];
  channels.forEach((channel, index) => {
    const osc = ctx.createOscillator();
    osc.frequency.value = 180 + index * 90;
    const gain = ctx.createGain();
    gain.gain.value = 0;
    const auxGain = ctx.createGain();
    auxGain.gain.value = 0;
    osc.connect(gain);
    gain.connect(masterNode);
    osc.connect(auxGain);
    auxGain.connect(auxNode);
    if (typeof osc.start === 'function') osc.start();
    nodes[channel.id] = { osc, gain, auxGain };
  });
  Object.assign(session.audio, { engine: 'webaudio', ctx, nodes, masterNode, auxNode, enabled: false });
  syncWebAudio(session);
  emit(session, 'audio:engine', { engine: 'webaudio', channels: Object.keys(nodes).length });
  return { ok: true, engine: 'webaudio', channels: Object.keys(nodes).length };
}

export function setAudioEnabled(session, enabled) {
  if (!session?.audio) return { ok: false, reason: 'SessÃ£o invÃ¡lida' };
  if (session.audio.engine !== 'webaudio') return { ok: false, reason: 'Web Audio nÃ£o foi iniciado' };
  session.audio.enabled = Boolean(enabled);
  const ctx = session.audio.ctx;
  if (ctx && typeof ctx[session.audio.enabled ? 'resume' : 'suspend'] === 'function') {
    ctx[session.audio.enabled ? 'resume' : 'suspend']();
  }
  syncWebAudio(session);
  emit(session, 'audio:enable', { enabled: session.audio.enabled });
  return { ok: true, enabled: session.audio.enabled };
}

export function syncWebAudio(session) {
  if (!session?.audio || session.audio.engine !== 'webaudio') return false;
  const state = audioState(session);
  const masterNode = session.audio.masterNode;
  if (masterNode?.gain) masterNode.gain.value = session.audio.enabled ? state.master / 400 : 0;
  if (session.audio.auxNode?.gain) session.audio.auxNode.gain.value = session.audio.enabled ? 0.1 : 0;
  for (const channel of state.channels) {
    const node = session.audio.nodes?.[channel.id];
    if (!node) continue;
    if (node.gain?.gain) node.gain.gain.value = session.audio.enabled ? channel.meter / 500 : 0;
    if (node.auxGain?.gain) node.auxGain.gain.value = session.audio.enabled ? channel.auxMeter / 800 : 0;
  }
  session.audio.effectiveAudio = state.effectiveAudio;
  return true;
}

function setAudioEngineFlag(session, enabled) {
  if (!session?.audio) return { ok: false, reason: 'SessÃ£o invÃ¡lida' };
  if (session.audio.engine !== 'webaudio') return { ok: false, reason: 'Web Audio nÃ£o foi iniciado' };
  return setAudioEnabled(session, enabled);
}

/* ---------- streaming simulado ---------- */
export const STREAM_FAULTS = [
  { id: 'dropped', label: 'Quadro perdido', fix: 'lower-bitrate' },
  { id: 'congestion', label: 'Congestionamento', fix: 'lower-bitrate' },
  { id: 'internet', label: 'Queda de internet', fix: 'switch-backup' },
  { id: 'encoder', label: 'Falha no encoder', fix: 'restart-encoder' },
  { id: 'audio-missing', label: 'Ãudio ausente', fix: 'restore-audio' }
];

export const STREAM_RECOVERIES = [
  { id: 'lower-bitrate', label: 'Reduzir bitrate' },
  { id: 'switch-backup', label: 'Trocar para backup' },
  { id: 'restart-encoder', label: 'Reiniciar encoder' },
  { id: 'restore-audio', label: 'Restaurar Ã¡udio' }
];

export function configureStream(session, patch = {}) {
  const cfg = session?.stream?.config;
  if (!cfg) return { ok: false, reason: 'Streaming indisponÃ­vel' };
  const allowed = ['sourceId', 'resolution', 'fps', 'bitrate', 'codec', 'destination', 'recording', 'backup'];
  for (const key of allowed) {
    if (patch[key] === undefined) continue;
    if (key === 'bitrate') cfg.bitrate = clamp(Math.round(num(patch[key], 4500)), 800, 12000);
    else if (key === 'fps') cfg.fps = clamp(Math.round(num(patch[key], 30)), 15, 60);
    else if (key === 'recording' || key === 'backup') cfg[key] = Boolean(patch[key]);
    else cfg[key] = String(patch[key]).slice(0, 60);
  }
  return { ok: true, config: { ...cfg } };
}

export function injectStreamFault(session, faultId) {
  if (!session?.stream) return { ok: false, reason: 'Streaming indisponÃ­vel' };
  const fault = STREAM_FAULTS.find((item) => item.id === faultId);
  if (!fault) return { ok: false, reason: 'Falha desconhecida' };
  const allowed = levelConfig(session.level).difficulty.faults;
  if (session.stream.faults.length >= allowed) {
    return { ok: false, reason: `NÃ­vel ${session.level} permite atÃ© ${allowed} falha(s) simultÃ¢nea(s)` };
  }
  if (session.stream.faults.includes(faultId)) return { ok: false, reason: 'Falha jÃ¡ ativa' };
  if (faultId === 'internet' && !session.stream.config.backup) {
    return { ok: false, reason: 'Sem link de backup na montagem/configuraÃ§Ã£o' };
  }
  session.stream.faults.push(faultId);
  return { ok: true, fault: faultId, fix: fault.fix };
}

export function recoverStream(session, action) {
  if (!session?.stream) return { ok: false, reason: 'Streaming indisponÃ­vel' };
  const repair = STREAM_RECOVERIES.find((item) => item.id === action);
  if (!repair) return { ok: false, reason: 'RecuperaÃ§Ã£o desconhecida' };
  const faults = STREAM_FAULTS.filter((item) => item.fix === action).map((item) => item.id);
  if (action === 'switch-backup' && !session.stream.config.backup) {
    return { ok: false, reason: 'Sem link de backup configurado' };
  }
  if (action === 'restore-audio' && !audioState(session).onAir) {
    return { ok: false, reason: 'Restaure o Ã¡udio da mesa antes de voltar a transmitir' };
  }
  const fixed = faults.filter((id) => session.stream.faults.includes(id));
  if (!fixed.length) return { ok: false, reason: 'Nenhuma falha desta categoria estÃ¡ ativa' };
  session.stream.faults = session.stream.faults.filter((id) => !fixed.includes(id));
  session.stream.recovered.push(...fixed);
  if (action === 'switch-backup') session.stream.backupActive = true;
  if (action === 'lower-bitrate') {
    session.stream.config.bitrate = clamp(Math.round(session.stream.config.bitrate * 0.6), 800, 12000);
    session.stream.droppedFrames = 0;
  }
  if (action === 'restart-encoder') session.stream.droppedFrames = 0;
  streamHealth(session);
  return { ok: true, fixed, action };
}

export function streamHealth(session) {
  if (!session?.stream) return null;
  const cfg = session.stream.config;
  const faults = session.stream.faults;
  const audio = audioState(session);
  const hasEncoder = Boolean(session.stream.devices.encoder);
  const hasSource = Boolean(cfg.sourceId || session.operation?.program);
  const actual = hasEncoder && hasSource ? cfg.bitrate : 0;
  let status = hasEncoder && hasSource ? 'ready' : 'no-signal';
  let droppedPct = 0;
  let latency = 45;
  const issues = [];

  // Presença física do cabo de rede: configuração não é conexão.
  const benchState = session.bench?.state && typeof session.bench.state === 'object' ? session.bench.state : session.bench;
  const cat = session.catalog || CATALOG;
  const encoderUid = session.stream.devices.encoder?.uid
    || (benchState?.devices || []).find((d) => (cat[d.type]?.ports || []).some((p) => p.type === 'rj45' && p.dir === 'out'))?.uid;
  const netUid = Array.isArray(benchState?.devices)
    ? benchState.devices.find((d) => d.type === 'local-internet')?.uid
    : null;
  const physicalLink = !encoderUid || !netUid
    ? false
    : (benchState?.cables || []).some((c) => c.type === 'rj45'
      && ((c.from?.uid === encoderUid && c.to?.uid === netUid) || (c.to?.uid === encoderUid && c.from?.uid === netUid)));
  if (!physicalLink) {
    status = 'fail';
    issues.push('Cabo de rede desconectado: sem dados');
  }

  if (faults.includes('dropped')) {
    status = 'degraded';
    droppedPct = clamp(Math.round(session.stream.droppedFrames / Math.max(1, session.clock.elapsed / 1000 + 1) / 2), 1, 40);
    issues.push('Quadro perdido: reduza o bitrate');
  }
  if (faults.includes('congestion')) {
    status = 'degraded';
    latency += 480;
    issues.push('Congestionamento: bitrate acima do link');
  }
  if (faults.includes('internet')) {
    status = session.stream.backupActive && cfg.backup ? 'degraded' : 'fail';
    issues.push('Internet principal fora: troque para o backup');
  }
  if (faults.includes('encoder')) {
    status = 'fail';
    issues.push('Encoder parou: reinicie');
  }
  if (session.stream.backupActive && cfg.backup) {
    if (status === 'ready') status = 'degraded';
    issues.push('Operando no link de backup');
  }
  const audioPresent = audio.onAir && !faults.includes('audio-missing');
  if (faults.includes('audio-missing')) issues.push('Ãudio ausente na transmissÃ£o');
  const effectiveBitrate = status === 'fail' ? 0 : Math.round(actual * (faults.includes('congestion') ? 0.55 : 1));
  const health = {
    status,
    sourceId: cfg.sourceId || session.operation?.program || null,
    resolution: cfg.resolution,
    fps: cfg.fps,
    codec: cfg.codec,
    destination: cfg.destination,
    targetBitrate: cfg.bitrate,
    bitrate: effectiveBitrate,
    droppedFrames: session.stream.droppedFrames,
    droppedPct,
    latencyMs: status === 'fail' ? 0 : latency,
    cpu: faults.includes('dropped') ? 94 : 38,
    encoder: Boolean(hasEncoder),
    recording: Boolean(cfg.recording && status !== 'fail'),
    backup: Boolean(cfg.backup),
    backupActive: Boolean(session.stream.backupActive && cfg.backup),
    audioPresent,
    audioLevel: audioPresent ? audio.level : 0,
    faults: [...faults, ...(physicalLink ? [] : ['rj45-disconnected'])],
    issues,
    healthy: status === 'ready' && audioPresent
  };
  session.stream.health = health;
  return health;
}

/* ---------- PTZ: comandos, presets, tally e enquadramento ---------- */
export function ptzState(session, sourceId) {
  if (!session?.ptz) return null;
  if (!session.ptz.state[sourceId]) {
    session.ptz.state[sourceId] = { focus: 50, presets: {}, tally: false };
  }
  return session.ptz.state[sourceId];
}

export function ptzCommand(session, sourceId, patch = {}) {
  const source = session?.operation?.sources?.find((item) => item.id === sourceId);
  if (!source?.ptz || !source.available) return { ok: false, reason: 'CÃ¢mera PTZ indisponÃ­vel' };
  const allowed = ['pan', 'tilt', 'zoom'];
  const applied = {};
  for (const key of allowed) {
    if (patch[key] !== undefined) applied[key] = num(patch[key], ptzFor(session.operation, sourceId)[key]);
  }
  if (!setPtz(session.operation, sourceId, applied)) return { ok: false, reason: 'Comando recusado pela cÃ¢mera' };
  const extra = ptzState(session, sourceId);
  if (patch.focus !== undefined) extra.focus = clamp(Math.round(num(patch.focus, 50)), 0, 100);
  extra.tally = session.operation.program === sourceId;
  const view = { ...ptzFor(session.operation, sourceId), focus: extra.focus };
  session.ptz.lastCommand = sourceId;
  return { ok: true, sourceId, view, tally: extra.tally };
}

export function ptzPreset(session, sourceId, slot, action = 'save') {
  const state = ptzState(session, sourceId);
  if (!state) return { ok: false, reason: 'CÃ¢mera PTZ indisponÃ­vel' };
  const key = String(clamp(Math.round(num(slot, 1)), 1, 4));
  if (action === 'save') {
    const view = { ...ptzFor(session.operation, sourceId), focus: state.focus };
    state.presets[key] = view;
    return { ok: true, action, slot: key, view };
  }
  const view = state.presets[key];
  if (!view) return { ok: false, reason: `Preset ${key} vazio` };
  const result = ptzCommand(session, sourceId, view);
  return result.ok ? { ...result, action, slot: key } : result;
}

export function ptzFraming(session, sourceId, target) {
  const source = session?.operation?.sources?.find((item) => item.id === sourceId);
  if (!source?.ptz) return { ok: false, reason: 'CÃ¢mera PTZ indisponÃ­vel', score: 0, hints: [] };
  const wanted = target || levelConfig(session.level).scenario.framing;
  const view = { ...ptzFor(session.operation, sourceId), focus: ptzState(session, sourceId).focus };
  const dp = Math.abs(view.pan - num(wanted.pan, 0)) / 100;
  const dt = Math.abs(view.tilt - num(wanted.tilt, 0)) / 100;
  const dz = Math.abs(view.zoom - num(wanted.zoom, 1)) / 8;
  const score = clamp(Math.round(100 - (dp * 42 + dt * 36 + dz * 22)), 0, 100);
  const hints = [];
  if (view.pan < num(wanted.pan, 0) - 5) hints.push('Pan para a direita');
  if (view.pan > num(wanted.pan, 0) + 5) hints.push('Pan para a esquerda');
  if (view.tilt < num(wanted.tilt, 0) - 5) hints.push('Tilt para cima');
  if (view.tilt > num(wanted.tilt, 0) + 5) hints.push('Tilt para baixo');
  if (view.zoom < num(wanted.zoom, 1) - 0.2) hints.push('Aproxime o zoom');
  if (view.zoom > num(wanted.zoom, 1) + 0.2) hints.push('Afaste o zoom');
  return { ok: score >= 80, score, view, target: wanted, hints, tally: session.operation.program === sourceId };
}

/* ---------- diretor: comandos, falhas e continuidade ---------- */
export function directorCue(session, commandId = null) {
  if (!session?.operation) return { ok: false, reason: 'SessÃ£o invÃ¡lida' };
  const command = commandId
    ? session.commands.find((item) => item.id === commandId)
    : currentCommand(session.operation);
  if (!command) return { ok: false, reason: 'NÃ£o hÃ¡ prÃ³ximo comando' };
  session.director.cue = command;
  emit(session, 'director:cue', { commandId: command.id, label: command.label, time: command.time });
  return { ok: true, command };
}

export function directorFault(session, faultId) {
  if (!session?.director) return { ok: false, reason: 'Diretor indisponÃ­vel' };
  const allowed = ['wrong-cue', 'missed-cue', 'continuity'];
  if (!allowed.includes(faultId)) return { ok: false, reason: 'Falha de direÃ§Ã£o desconhecida' };
  const limit = levelConfig(session.level).difficulty.faults;
  if (session.director.injected.length >= limit) return { ok: false, reason: 'Limite de falhas do nÃ­vel atingido' };
  session.director.injected.push(faultId);
  if (faultId === 'continuity') session.director.continuityBreaks += 1;
  if (faultId === 'missed-cue' && session.director.cue) {
    applyCommand(session.operation);
    session.director.cue = null;
  }
  return { ok: true, fault: faultId };
}

export function directorContinuity(session) {
  const log = session?.operation?.log || [];
  const expected = session?.commands || [];
  let breaks = session?.director?.continuityBreaks || 0;
  log.forEach((entry, index) => {
    if (entry.status !== 'hit') { breaks += 1; return; }
    if (index > 0 && entry.program === log[index - 1].program &&
      expected[index]?.sourceId !== expected[index - 1]?.sourceId) breaks += 1;
  });
  const score = clamp(Math.round(100 * (1 - breaks / Math.max(1, log.length || expected.length || 1))), 0, 100);
  return { ok: breaks === 0, score, breaks, commands: expected.length, resolved: log.length };
}

/* ---------- placar unificado ---------- */
export function sessionResult(session) {
  if (!session) return null;
  const base = operationResult(session.operation);
  const gc = gcAudit(session);
  const stream = streamHealth(session);
  const audio = audioState(session);
  const continuity = directorContinuity(session);
  const ptzId = session.ptz.lastCommand || session.sources.find((item) => item.ptz)?.id;
  const framing = ptzId ? ptzFraming(session, ptzId) : { score: null, ok: false };
  const result = {
    ...base,
    level: session.level,
    levelId: session.levelId,
    station: session.station,
    elapsedMs: session.clock.elapsed,
    events: session.events.length,
    tallyMode: session.tally.mode,
    gcOnAir: Boolean(session.gc.onAir),
    gcCorrect: gc.ok,
    gcIssues: gc.issues.length,
    gcIncorrectOnAir: gcIncorrectOnAir(session),
    audioEffective: audio.effectiveAudio,
    audioEngine: audio.engine,
    streamStatus: stream.status,
    streamHealthy: stream.healthy,
    streamRecovered: session.stream.recovered.length,
    ptzScore: framing.score,
    continuityScore: continuity.score,
    continuityBreaks: continuity.breaks
  };
  session.result = result;
  return result;
}

