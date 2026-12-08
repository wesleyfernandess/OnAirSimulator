// LÃ³gica pura da pÃ¡gina de OperaÃ§Ã£o.
// Deriva as fontes reais da bancada salva, monta os comandos do diretor a partir do
// rundown da fase e pontua o corte. Sem DOM: pode ser importado pelo Node nos testes.
import { CATALOG } from './equipment.js';
import { computeActive, missing, onAir } from '../engine/graph.js';

// Ordem do multiview: cÃ¢meras primeiro, depois as fontes de computador.
// GC Ã© overlay do programa e replay Ã© um clipe marcado na hora: nenhum dos dois vira
// fonte independente do multiview.
export const SOURCE_KINDS = ['camera', 'slides', 'playback'];
export const SOURCE_KIND_LABEL = {
  camera: 'CÃ¢mera',
  slides: 'Slides',
  playback: 'Playback',
  graphics: 'GC',
  replay: 'Replay'
};
const ROLE_OF_KIND = {
  camera: 'camera',
  slides: 'slides',
  playback: 'playback'
};

const clamp = (n, min, max) => Math.min(max, Math.max(min, n));

// Bancada salva pelo jogo: { devices, cables } ou { state: { devices, cables }, seen, difficulty }.
// Aceita objeto ou JSON. Devolve null quando nÃ£o hÃ¡ uma bancada reconhecÃ­vel.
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

// MantÃ©m sÃ³ equipamentos que existem no catÃ¡logo e remove UIDs repetidos (o motor usa UID como chave).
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

// Fontes de vÃ­deo existentes na bancada. NÃ£o inventa nada: cada fonte vem de um equipamento real.
// available = equipamento ligado (entradas obrigatÃ³rias, como energia, atendidas pelo motor).
// live = o sinal tambÃ©m chega Ã  internet pelo grafo; serve de leitura, nÃ£o bloqueia a operaÃ§Ã£o.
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
        // A cÃ¢mera PTZ ganha controles de pan/tilt/zoom na operaÃ§Ã£o.
        ptz: Boolean(def.roles?.includes('camera-ptz')),
        reason: available ? '' : (!patched ? 'Microfone sem cabo' : (missing(catalog, state, device.uid, active)[0] || 'Sem sinal'))
      });
    }
  }
  return sources;
}

/* ---------- Ã¡udio derivado da bancada ---------- */
// Tipos de equipamento de Ã¡udio que a operaÃ§Ã£o reconhece. O console Ã© a mesa de som,
// a interface ou a mesa do PA do local; microfone Ã© qualquer role mic/mic-wireless.
// Nada Ã© inventado: sÃ³ entra o que existe na bancada.
const AUDIO_KIND_LABEL = {
  console: 'Mesa de som',
  mic: 'Microfone',
  stagebox: 'Stagebox',
  pa: 'PA'
};

function audioKindOf(type, def) {
  const roles = def?.roles || [];
  if (roles.includes('audio-mixer') || roles.includes('pa-feed') || type.startsWith('interface')) return 'console';
  if (roles.includes('stagebox')) return 'stagebox';
  if (roles.includes('pa-speaker') || roles.includes('pa-amp')) return 'pa';
  if (roles.includes('mic') || roles.includes('mic-wireless')) return 'mic';
  return null;
}

function emptyAudio() {
  return { sources: [], channels: [], console: null, micCount: 0, ready: false, master: 80 };
}

function audioSourcesFor(state, catalog, active) {
  const counters = {};
  const sources = [];
  for (const device of state.devices) {
    const def = catalog[device.type];
    const kind = audioKindOf(device.type, def);
    if (!kind) continue;
    counters[kind] = (counters[kind] || 0) + 1;
    const n = counters[kind];
    const patched = kind !== 'mic' || (state.cables || []).some((c) => c.from?.uid === device.uid || c.to?.uid === device.uid);
    const available = active.get(device.uid) === true && patched;
    const typeLabel = kind === 'console' && device.type.startsWith('interface')
      ? 'Interface de Ã¡udio'
      : AUDIO_KIND_LABEL[kind];
    sources.push({
      id: `audio:${kind}:${device.uid}`,
      label: n === 1 ? typeLabel : `${typeLabel} ${n}`,
      kind,
      deviceUid: device.uid,
      deviceType: device.type,
      deviceName: def.name || device.type,
      available,
      reason: available ? '' : (!patched ? 'Microfone sem cabo' : (missing(catalog, state, device.uid, active)[0] || 'Sem sinal'))
    });
  }
  return sources;
}

// Fontes de Ã¡udio da bancada: mesa/interface, microfones, stagebox e caixas do PA.
// Equipamento sem energia (ou microfone sem pilha) fica indisponÃ­vel e com motivo.
export function audioSourcesFromBench(bench, catalog = CATALOG) {
  const state = usableState(bench, catalog);
  if (!state || !state.devices.length) return [];
  return audioSourcesFor(state, catalog, computeActive(catalog, state));
}

// Canais da operaÃ§Ã£o derivados dos microfones ativos e do console ativo.
// Com 1 mic + mesa: canal do mic + canal de mÃºsica/playback (2 faders).
// Com 2 mics + mesa: 2 canais de mic + mÃºsica. Sem console ativo nÃ£o hÃ¡ caminho de Ã¡udio,
// entÃ£o nenhum canal Ã© exibido (a operaÃ§Ã£o nÃ£o inventa faders).
export function audioFromBench(bench, catalog = CATALOG) {
  const state = usableState(bench, catalog);
  if (!state || !state.devices.length) return emptyAudio();
  const active = computeActive(catalog, state);
  const sources = audioSourcesFor(state, catalog, active);
  const consoleSource = sources.find(s => s.kind === 'console' && s.available) || null;
  const mics = sources.filter(s => s.kind === 'mic' && s.available);
  const channels = [];
  if (consoleSource) {
    mics.forEach((mic, i) => {
      channels.push({
        id: `ch:mic:${mic.deviceUid}`,
        label: `Microfone ${i + 1}`,
        kind: 'mic',
        deviceUid: mic.deviceUid,
        deviceName: mic.deviceName,
        level: 78,
        mute: false
      });
    });
    // A mÃºsica/playback entra pela mesa. Ã‰ um canal derivado do console, nÃ£o um mic inventado.
    channels.push({
      id: 'ch:music',
      label: 'MÃºsica / Playback',
      kind: 'music',
      deviceUid: null,
      deviceName: 'Fonte musical da operaÃ§Ã£o',
      level: 65,
      mute: false
    });
  }
  return {
    sources,
    channels,
    console: consoleSource
      ? {
        uid: consoleSource.deviceUid,
        deviceUid: consoleSource.deviceUid,
        deviceType: consoleSource.deviceType,
        label: consoleSource.label,
        deviceName: consoleSource.deviceName
      }
      : null,
    micCount: mics.length,
    ready: Boolean(consoleSource && mics.length),
    master: 80
  };
}

function normalizeAudio(audio) {
  const base = emptyAudio();
  if (!audio || typeof audio !== 'object') return base;
  const channels = (Array.isArray(audio.channels) ? audio.channels : []).map((channel, i) => ({
    ...channel,
    id: channel.id || `ch-${i + 1}`,
    kind: channel.kind === 'music' ? 'music' : 'mic',
    label: String(channel.label || (channel.kind === 'music' ? 'MÃºsica / Playback' : `Microfone ${i + 1}`)),
    deviceUid: channel.deviceUid ?? null,
    deviceName: String(channel.deviceName || ''),
    level: clamp(Number.isFinite(Number(channel.level)) ? Number(channel.level) : 78, 0, 100),
    mute: Boolean(channel.mute)
  }));
  return {
    sources: Array.isArray(audio.sources) ? audio.sources.map(s => ({ ...s })) : [],
    channels,
    console: audio.console ? { ...audio.console } : null,
    micCount: Number.isFinite(Number(audio.micCount))
      ? Number(audio.micCount)
      : channels.filter(c => c.kind === 'mic').length,
    ready: audio.ready != null
      ? Boolean(audio.ready)
      : Boolean(audio.console && channels.some(c => c.kind === 'mic')),
    master: clamp(Number.isFinite(Number(audio.master)) ? Number(audio.master) : 80, 0, 100)
  };
}

// Estado do Ã¡udio do programa. SÃ³ hÃ¡ Ã¡udio no ar quando existe console ativo, microfone
// ativo (canal de mic), o mic nÃ£o estÃ¡ no mute, o fader nÃ£o estÃ¡ no zero e o master abre.
// MÃºsica/playback ajuda no nÃ­vel, mas sozinha nÃ£o substitui o caminho de microfone.
export function audioStatus(operation) {
  const audio = operation?.audio;
  if (!audio || !audio.console) {
    return { ready: false, onAir: false, level: 0, reason: 'Sem mesa de som na montagem' };
  }
  const mics = audio.channels.filter(c => c.kind === 'mic');
  if (!mics.length) {
    return { ready: false, onAir: false, level: 0, reason: 'Sem microfone ativo' };
  }
  const open = mics.filter(c => !c.mute && c.level > 0);
  if (!open.length) {
    const reason = mics.every(c => c.mute) ? 'Microfone no mute' : 'Fader do microfone no zero';
    return { ready: true, onAir: false, level: 0, reason };
  }
  if (audio.master <= 0) {
    return { ready: true, onAir: false, level: 0, reason: 'Master no zero' };
  }
  const micLevel = Math.max(...open.map(c => c.level));
  const music = audio.channels.find(c => c.kind === 'music' && !c.mute && c.level > 0);
  const level = Math.round(audio.master / 100 * Math.min(100, micLevel + (music ? music.level * 0.35 : 0)));
  return level > 0
    ? { ready: true, onAir: true, level, reason: '' }
    : { ready: true, onAir: false, level: 0, reason: 'Ãudio mudo' };
}

// Faders simulados 0â€“100. Devolve false quando o canal nÃ£o existe.
export function setFader(operation, channelId, value) {
  const channel = operation?.audio?.channels?.find(c => c.id === channelId);
  if (!channel) return false;
  channel.level = clamp(Math.round(Number(value) || 0), 0, 100);
  return true;
}

export function setMaster(operation, value) {
  if (!operation?.audio) return false;
  operation.audio.master = clamp(Math.round(Number(value) || 0), 0, 100);
  return true;
}

// Alterna o mute do canal. Devolve o novo estado (true = mudo) ou null se nÃ£o existe.
export function toggleMute(operation, channelId) {
  const channel = operation?.audio?.channels?.find(c => c.id === channelId);
  if (!channel) return null;
  channel.mute = !channel.mute;
  return channel.mute;
}

/* ---------- GC (overlay do programa) ---------- */
// O gerador de caracteres nÃ£o Ã© uma fonte do multiview: ele entra como overlay textual
// sobre o program. SÃ³ existe se houver um equipamento graphics ATIVO na bancada.
export function gcFromBench(bench, catalog = CATALOG) {
  const state = usableState(bench, catalog);
  const missingGc = { available: false, deviceUid: null, deviceType: null, deviceName: '' };
  if (!state || !state.devices.length) return missingGc;
  const active = computeActive(catalog, state);
  const device = state.devices.find(d =>
    catalog[d.type]?.roles?.includes('graphics') && active.get(d.uid) === true);
  if (!device) return missingGc;
  return {
    available: true,
    deviceUid: device.uid,
    deviceType: device.type,
    deviceName: catalog[device.type].name || device.type
  };
}

export function setGc(operation, { name, role } = {}) {
  if (!operation?.gc) return false;
  if (name !== undefined) operation.gc.name = String(name).slice(0, 80);
  if (role !== undefined) operation.gc.role = String(role).slice(0, 80);
  return true;
}

// Ativa/desativa o overlay. Sem gerador ativo nÃ£o liga; sem nome nem funÃ§Ã£o tambÃ©m nÃ£o.
// `used` fica marcado para o resultado assim que o GC vai ao ar uma vez.
export function toggleGc(operation, on) {
  if (!operation?.gc?.available) return false;
  const next = on === undefined ? !operation.gc.active : Boolean(on);
  if (next && !operation.gc.name.trim() && !operation.gc.role.trim()) return false;
  operation.gc.active = next;
  if (next) operation.gc.used = true;
  return true;
}

/* ---------- Replay (clipe do Ãºltimo corte) ---------- */
// Servidor de replay ativo na bancada. Sem ele, o botÃ£o REPLAY fica indisponÃ­vel.
export function replayFromBench(bench, catalog = CATALOG) {
  const state = usableState(bench, catalog);
  const missingReplay = { available: false, serverUid: null, serverName: '', deviceType: null };
  if (!state || !state.devices.length) return missingReplay;
  const active = computeActive(catalog, state);
  const device = state.devices.find(d =>
    catalog[d.type]?.roles?.includes('replay') && active.get(d.uid) === true);
  if (!device) return missingReplay;
  return {
    available: true,
    serverUid: device.uid,
    serverName: catalog[device.type].name || device.type,
    deviceType: device.type
  };
}

// Marca o Ãºltimo corte como clipe e coloca o clipe no preview. O clipe Ã© uma fonte
// sintÃ©tica criada pelo servidor de replay; nÃ£o Ã© o servidor virando fonte fixa.
export function markReplay(operation) {
  const replay = operation?.replay;
  if (!replay?.available || !replay.lastCut) return false;
  const origin = operation.sources.find(s => s.id === replay.lastCut && s.kind !== 'replay');
  if (!origin || !origin.available) return false;
  const label = `Replay Â· ${origin.label}`;
  let clip = operation.sources.find(s => s.id === 'replay:clip');
  if (!clip) {
    clip = {
      id: 'replay:clip',
      kind: 'replay',
      label,
      deviceUid: replay.serverUid || 'replay',
      deviceType: replay.deviceType || 'servidor-replay',
      deviceName: replay.serverName || 'Servidor de replay',
      available: true,
      live: false,
      ptz: false,
      synthetic: true,
      clipOf: origin.id,
      reason: ''
    };
    operation.sources.push(clip);
  } else {
    Object.assign(clip, { label, available: true, clipOf: origin.id, deviceName: replay.serverName || clip.deviceName });
  }
  replay.clip = { id: clip.id, sourceId: origin.id, label };
  operation.preview = clip.id;
  return true;
}

// Volta do replay para o programa que estava no ar antes do clipe.
export function returnFromReplay(operation) {
  const replay = operation?.replay;
  if (!replay?.returnTo) return false;
  const target = operation.sources.find(s => s.id === replay.returnTo && s.available);
  replay.returnTo = null;
  if (!target) return false;
  operation.program = target.id;
  operation.preview = null;
  return true;
}

/* ---------- Tally ---------- */
// Central de tally ativa. Sem ela o indicador NO AR do tile Ã© local: ajuda o operador,
// mas nÃ£o conta como tally oficial da montagem.
export function tallyFromBench(bench, catalog = CATALOG) {
  const state = usableState(bench, catalog);
  const local = { official: false, deviceUid: null, deviceName: '' };
  if (!state || !state.devices.length) return local;
  const active = computeActive(catalog, state);
  const device = state.devices.find(d =>
    catalog[d.type]?.roles?.includes('tally') && active.get(d.uid) === true);
  if (!device) return local;
  return {
    official: true,
    deviceUid: device.uid,
    deviceName: catalog[device.type].name || device.type
  };
}

/* ---------- PTZ ---------- */
const PTZ_DEFAULT = { pan: 0, tilt: 0, zoom: 1 };

export function ptzFor(operation, sourceId) {
  const current = operation?.ptz?.[sourceId];
  return {
    pan: current?.pan ?? PTZ_DEFAULT.pan,
    tilt: current?.tilt ?? PTZ_DEFAULT.tilt,
    zoom: current?.zoom ?? PTZ_DEFAULT.zoom
  };
}

// Pan/tilt em -100..100 e zoom em 1..8. SÃ³ cÃ¢meras com role camera-ptz aceitam o ajuste.
export function setPtz(operation, sourceId, patch = {}) {
  const source = operation?.sources?.find(s => s.id === sourceId);
  if (!source?.ptz || !source.available) return false;
  const current = ptzFor(operation, sourceId);
  if (!operation.ptz) operation.ptz = {};
  operation.ptz[sourceId] = {
    pan: clamp(Number.isFinite(Number(patch.pan)) ? Number(patch.pan) : current.pan, -100, 100),
    tilt: clamp(Number.isFinite(Number(patch.tilt)) ? Number(patch.tilt) : current.tilt, -100, 100),
    zoom: clamp(Number.isFinite(Number(patch.zoom)) ? Number(patch.zoom) : current.zoom, 1, 8)
  };
  return true;
}

// Um Ãºnico ponto de entrada para a pÃ¡gina: tudo o que a bancada oferece Ã  operaÃ§Ã£o.
export function benchSetup(bench, catalog = CATALOG) {
  return {
    sources: sourcesFromBench(bench, catalog),
    audio: audioFromBench(bench, catalog),
    gc: gcFromBench(bench, catalog),
    replay: replayFromBench(bench, catalog),
    tally: tallyFromBench(bench, catalog)
  };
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
// TÃ­tulo pesa o dobro da descriÃ§Ã£o. Sem palavra-chave, o padrÃ£o Ã© cÃ¢mera.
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

// "19:05" no relÃ³gio do evento. Devolve segundos desde a meia-noite (ou null).
export function rundownSeconds(time) {
  const match = /^(\d{1,2}):(\d{2})$/.exec(String(time || '').trim());
  return match ? Number(match[1]) * 3600 + Number(match[2]) * 60 : null;
}

// Comandos do diretor a partir do rundown da fase. SÃ³ entram fontes que existem e estÃ£o
// disponÃ­veis na montagem. Linhas sem a fonte correspondente sÃ£o ignoradas, nunca inventadas.
// GC e replay nÃ£o estÃ£o no multiview; seus cues nÃ£o viram fonte de vÃ­deo independente.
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

// Estado editÃ¡vel da operaÃ§Ã£o. ComeÃ§a no preto, com a primeira fonte disponÃ­vel no preview.
export function createOperation({
  sources = [],
  commands = [],
  program = null,
  preview,
  audio = null,
  gc = null,
  replay = null,
  tally = null
} = {}) {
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
  const audioState = normalizeAudio(audio);
  const gcState = {
    available: Boolean(gc?.available),
    deviceUid: gc?.deviceUid || null,
    deviceName: gc?.deviceName || '',
    active: Boolean(gc?.active),
    name: String(gc?.name || ''),
    role: String(gc?.role || ''),
    used: Boolean(gc?.used)
  };
  const replayState = {
    available: Boolean(replay?.available),
    serverUid: replay?.serverUid || null,
    serverName: replay?.serverName || '',
    clip: replay?.clip ? { ...replay.clip } : null,
    lastCut: replay?.lastCut || null,
    plays: Math.max(0, Number(replay?.plays) || 0),
    returnTo: null
  };
  const tallyState = {
    official: Boolean(tally?.official),
    deviceUid: tally?.deviceUid || null,
    deviceName: tally?.deviceName || ''
  };
  return {
    sources: list,
    commands: cmds,
    index: 0,
    program: program && byId(program) ? program : null,
    preview: chosenPreview,
    hits: 0,
    errors: 0,
    finished: cmds.length === 0,
    log: [],
    audio: audioState,
    gc: gcState,
    replay: replayState,
    tally: tallyState,
    ptz: {}
  };
}

export const currentCommand = (operation) =>
  operation && !operation.finished ? operation.commands[operation.index] || null : null;

// Seleciona uma fonte no preview. Fonte inexistente ou sem sinal nÃ£o pode ser escolhida.
export function setPreview(operation, sourceId) {
  if (!operation) return false;
  const source = operation.sources.find(s => s.id === sourceId);
  if (!source || !source.available) return false;
  operation.preview = sourceId;
  return true;
}

// CUT: leva o preview ao program e devolve o antigo program ao preview (como uma mesa real).
// TambÃ©m registra o Ãºltimo corte para o replay e, quando o clipe vai ao ar, conta a reproduÃ§Ã£o.
export function cut(operation) {
  if (!operation) return false;
  const source = operation.sources.find(s => s.id === operation.preview);
  if (!source || !source.available) return false;
  const previous = operation.program;
  const previousSource = operation.sources.find(s => s.id === previous);
  operation.program = source.id;
  const back = operation.sources.find(s => s.id === previous);
  operation.preview = back && back.available ? previous : null;

  if (operation.replay) {
    if (source.kind === 'replay') {
      operation.replay.plays += 1;
      operation.replay.returnTo = previousSource && previousSource.kind !== 'replay' ? previous : null;
    } else if (previousSource && previousSource.kind !== 'replay') {
      operation.replay.lastCut = previous;
    } else if (!previous && !operation.replay.lastCut) {
      // Sem programa anterior, o prÃ³prio primeiro corte vira o clipe disponÃ­vel.
      operation.replay.lastCut = source.id;
    }
  }
  return true;
}

export const take = cut;

// Avalia o comando atual: acerto se a fonte pedida estÃ¡ no program neste momento.
// AvanÃ§a a fila mesmo no erro, para o diretor seguir o roteiro.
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

// Placar da operaÃ§Ã£o. Separado da montagem: nÃ£o mexe em estrelas, XP, dinheiro nem carreira.
// Inclui os recursos usados (GC, replay, Ã¡udio e tally) e a linha que liga a operaÃ§Ã£o Ã  montagem.
export function operationResult(operation) {
  const total = operation?.commands?.length || 0;
  const hits = operation?.hits || 0;
  const errors = operation?.errors || 0;
  const resolved = hits + errors;
  const missed = Math.max(0, total - resolved);
  const accuracy = resolved ? Math.round((hits / resolved) * 100) : 0;
  const audio = audioStatus(operation);
  const sourceCount = (operation?.sources || []).filter(s => !s.synthetic).length;
  return {
    hits,
    errors,
    total,
    resolved,
    pending: missed,
    missed,
    accuracy,
    finished: Boolean(operation?.finished) || (total > 0 && resolved >= total),
    gcUsed: Boolean(operation?.gc?.used),
    replayUsed: Boolean((operation?.replay?.plays || 0) > 0),
    audioOnAir: audio.onAir,
    audioLevel: audio.level,
    audioReason: audio.reason,
    audioChannels: operation?.audio?.channels?.length || 0,
    sourceCount,
    tallyMode: operation?.tally?.official ? 'oficial' : 'local',
    assemblyLine: `OperaÃ§Ã£o veio da montagem Â· ${sourceCount} fonte${sourceCount === 1 ? '' : 's'}`
  };
}

