// Testes das sete estações de operação: contrato compartilhado, níveis, GC, áudio,
// streaming, PTZ, diretor e o placar unificado. Sem DOM e sem navegador.
import test from 'node:test';
import assert from 'node:assert/strict';
import { BRIEFINGS } from '../src/data/briefings.js';
import {
  LEVELS, STATIONS, STATION_IDS, SESSION_CONTRACT,
  GC_TEMPLATES, STREAM_FAULTS, STREAM_RECOVERIES,
  levelConfig, unlockedStations, stationUnlocked, isToolUnlocked,
  createStationSession, dispatch, tick, startClock,
  setGcTemplate, setGcField, gcTakeIn, gcTakeOut, gcAudit, gcIncorrectOnAir,
  audioState, toggleChannelSolo, changeAux, changeGain, changeFader, toggleChannelMute, changeMaster,
  attachWebAudio, setAudioEnabled,
  configureStream, injectStreamFault, recoverStream, streamHealth,
  ptzCommand, ptzPreset, ptzFraming, ptzState,
  directorCue, directorFault, directorContinuity, sessionResult
} from '../src/ui/operation-stations.js';

const AC_DEVICES = new Set([
  'cam-fixa', 'cam-ptz-ndi', 'notebook', 'mesa-som', 'gerador-caracteres',
  'servidor-replay', 'pc-encoder', 'gravador-2ch', 'modem-4g', 'tally-controller'
]);

function fullBench() {
  const spec = [
    'cam-fixa', 'cam-ptz-ndi', 'notebook', 'mic-fio', 'mic-sf', 'mesa-som',
    'gerador-caracteres', 'servidor-replay', 'pc-encoder', 'gravador-2ch',
    'modem-4g', 'tally-controller'
  ];
  const devices = [], cables = [], counts = {};
  let sockets = 0;
  const add = (type) => {
    counts[type] = (counts[type] || 0) + 1;
    const uid = `${type}#${counts[type]}`;
    devices.push({ uid, type, x: 0, y: 0 });
    return uid;
  };
  for (const type of spec) {
    const uid = add(type);
    if (type === 'mic-sf') {
      const battery = add('pilhas');
      cables.push({ id: `bat-${uid}`, from: { uid: battery, port: 'out-pilha-1' },
        to: { uid, port: 'in-pilha-1' }, type: 'pilha' });
    }
    if (AC_DEVICES.has(type)) {
      if (sockets % 3 === 0) add('local-tomada');
      const port = (sockets % 3) + 1;
      cables.push({ id: `ac-${uid}`, from: { uid: `local-tomada#${Math.floor(sockets / 3) + 1}`, port: `out-ac-${port}` },
        to: { uid, port: 'in-ac-1' }, type: 'ac' });
      sockets += 1;
    }
  }
  return { devices, cables };
}

const phase = BRIEFINGS.find((item) => item.id === 'f1-forum');
const session = (level = 6, bench = fullBench()) =>
  createStationSession({ bench, phase, phaseId: 'f1-forum', level });

test('níveis: seis degraus progressivos com identidade própria', () => {
  assert.equal(LEVELS.length, 6);
  assert.deepEqual(LEVELS.map((level) => level.id),
    ['iniciacao', 'operador', 'intermediario', 'profissional', 'broadcast', 'direcao']);
  assert.deepEqual(LEVELS.map((level) => level.name),
    ['Iniciação', 'Operador', 'Intermediário', 'Profissional', 'Broadcast', 'Direção']);
  for (const level of LEVELS) {
    assert.ok(level.summary.length > 20);
    assert.ok(level.stations.length > 0 && level.tools.length > 0);
  }
});

test('níveis: dificuldade não é só tempo (estações, ferramentas, falhas, informação, coordenação)', () => {
  const d = LEVELS.map((level) => level.difficulty);
  for (let i = 1; i < d.length; i += 1) {
    assert.ok(d[i].cueMs[1] <= d[i - 1].cueMs[1], 'tempo tende a encurtar');
    assert.ok(d[i].faults >= d[i - 1].faults, 'falhas não regredem');
    assert.ok(d[i].infoFields >= d[i - 1].infoFields, 'carga de informação não regredem');
    assert.ok(d[i].coordination >= d[i - 1].coordination, 'coordenação não regredem');
    assert.ok(LEVELS[i].stations.length >= LEVELS[i - 1].stations.length, 'estações não regredem');
    assert.ok(LEVELS[i].tools.length >= LEVELS[i - 1].tools.length, 'ferramentas não regredem');
  }
  assert.deepEqual(d.map((item) => item.faults), [0, 0, 1, 2, 3, 4]);
  assert.ok(d[5].infoFields > d[0].infoFields);
  assert.ok(LEVELS[5].tools.length > LEVELS[0].tools.length * 3);
  assert.equal(levelConfig(99).level, 6);
});

test('níveis: liberações por estação e por ferramenta', () => {
  assert.deepEqual(unlockedStations(1), ['cortar']);
  assert.equal(stationUnlocked(2, 'replay'), true);
  assert.equal(stationUnlocked(2, 'gc'), false);
  assert.equal(stationUnlocked(6, 'diretor'), true);
  assert.equal(isToolUnlocked(3, 'gc-lowerThird'), true);
  assert.equal(isToolUnlocked(3, 'solo'), false);
  assert.equal(isToolUnlocked(4, 'solo'), true);
  assert.equal(isToolUnlocked(5, 'tally-official'), true);
  assert.equal(isToolUnlocked(1, 'tally-official'), false);
});

test('estações: sete estações navegáveis e contrato único de sessão', () => {
  assert.deepEqual(STATION_IDS, ['cortar', 'replay', 'gc', 'audio', 'streaming', 'ptz', 'diretor']);
  assert.equal(new Set(STATION_IDS).size, 7);
  for (const key of SESSION_CONTRACT) assert.ok(session(6).contract.startsWith('onair.operation.stations/'));
  const state = session(6);
  for (const key of SESSION_CONTRACT) assert.ok(Object.prototype.hasOwnProperty.call(state, key), key);
  assert.equal(state.contract, 'onair.operation.stations/1');
});

test('sessão: fontes, comandos e tally vêm da bancada e são compartilhados', () => {
  const state = session(6);
  assert.ok(state.sources.length >= 3, 'câmeras, notebook e demais fontes reais');
  assert.deepEqual(state.operation.sources.map((source) => source.id), state.sources.map((source) => source.id));
  assert.equal(state.commands.length, state.operation.commands.length);
  assert.equal(state.tally.mode, 'oficial');
  assert.ok(state.commands.length > 0);
});

test('sessão: troca de estação respeita o nível e registra evento', () => {
  const beginner = session(1);
  const denied = dispatch(beginner, { type: 'station:switch', station: 'gc' });
  assert.equal(denied.ok, false);
  assert.equal(beginner.station, 'cortar');
  const full = session(6);
  const result = dispatch(full, { type: 'station:switch', station: 'streaming' });
  assert.equal(result.ok, true);
  assert.equal(full.station, 'streaming');
  assert.equal(full.events.at(-1).type, 'station:switch');
  assert.equal(dispatch(full, { type: 'não:existe' }).ok, false);
});

test('relógio: o mesmo instante move o GC cronômetro e os eventos', () => {
  const state = session(6);
  startClock(state);
  assert.equal(dispatch(state, { type: 'gc:template', template: 'cronometro' }).ok, true);
  assert.equal(dispatch(state, { type: 'gc:field', field: 'label', value: 'Tempo' }).ok, true);
  assert.equal(gcTakeIn(state).ok, true);
  tick(state, 4200);
  assert.equal(state.clock.elapsed, 4200);
  assert.equal(state.gc.program.fields.seconds, '4');
  assert.ok(state.events.every((event) => event.at >= 0));
});

test('cortar: preview, CUT e tally compartilhados com o programa', () => {
  const state = session(6);
  const first = state.sources.find((source) => source.available);
  assert.equal(dispatch(state, { type: 'preview:set', sourceId: first.id }).ok, true);
  assert.equal(dispatch(state, { type: 'cut' }).ok, true);
  assert.equal(state.operation.program, first.id);
  assert.equal(state.tally.program, first.id);
  assert.equal(dispatch(state, { type: 'cut' }).ok, false, 'sem preview não há novo corte');
});

test('replay: exige servidor ativo, marca o último corte e volta ao programa', () => {
  const state = session(6);
  const first = state.sources.find((source) => source.available);
  dispatch(state, { type: 'preview:set', sourceId: first.id });
  dispatch(state, { type: 'cut' });
  assert.equal(dispatch(state, { type: 'replay:mark' }).ok, true);
  assert.equal(state.operation.replay.clip.id, 'replay:clip');
  assert.equal(dispatch(state, { type: 'preview:set', sourceId: 'replay:clip' }).ok, true);
  dispatch(state, { type: 'cut' });
  assert.equal(state.operation.replay.returnTo, first.id);
  assert.equal(dispatch(state, { type: 'replay:return' }).ok, true);
  assert.equal(state.operation.program, first.id);
});

test('GC: seis modelos, entradas/saída e program separado do preview', () => {
  assert.deepEqual(GC_TEMPLATES.map((item) => item.id),
    ['lowerThird', 'cartela', 'placar', 'cronometro', 'tabela', 'patrocinador']);
  const state = session(6);
  assert.equal(setGcTemplate(state, 'lowerThird').ok, true);
  assert.equal(setGcField(state, 'name', 'Marina Costa').ok, true);
  assert.equal(setGcField(state, 'role', 'Apresentadora').ok, true);
  assert.equal(gcTakeIn(state).ok, true);
  assert.equal(state.gc.onAir, true);
  assert.equal(state.gc.program.fields.name, 'Marina Costa');
  assert.equal(state.operation.gc.name, 'Marina Costa');
  assert.equal(setGcField(state, 'name', 'Nome errado').ok, true);
  assert.equal(state.gc.preview.fields.name, 'Nome errado');
  assert.equal(state.gc.program.fields.name, 'Marina Costa', 'o que está no ar não muda ao editar');
  assert.equal(gcTakeOut(state).ok, true);
  assert.equal(state.gc.onAir, false);
});

test('GC: modelo bloqueado no nível não entra no ar', () => {
  const state = session(3);
  assert.equal(setGcTemplate(state, 'placar').ok, false);
  assert.equal(setGcTemplate(state, 'lowerThird').ok, true);
  assert.equal(setGcTemplate(state, 'inexistente').ok, false);
});

test('GC: detecta informação incorreta no ar e acusa campo crítico', () => {
  const state = session(3);
  setGcField(state, 'name', 'Pessoa errada');
  setGcField(state, 'role', 'Apresentadora');
  gcTakeIn(state);
  const audit = gcAudit(state);
  assert.equal(audit.ok, false);
  assert.equal(gcIncorrectOnAir(state), true);
  assert.equal(audit.issues[0].field, 'name');
  assert.equal(audit.issues[0].critical, true);
  assert.equal(audit.issues[0].expected, 'Marina Costa');
});

test('GC: auditoria limpa quando o ar corresponde ao briefing', () => {
  const state = session(3);
  gcTakeIn(state);
  const audit = gcAudit(state);
  assert.equal(audit.ok, true);
  assert.equal(audit.issues.length, 0);
  assert.equal(gcIncorrectOnAir(state), false);
});

test('áudio: canais derivados da bancada e mute/fader/master no estado', () => {
  const state = session(6);
  const first = state.operation.audio.channels[0];
  assert.ok(state.operation.audio.channels.length >= 2);
  assert.equal(audioState(state).onAir, true);
  assert.equal(toggleChannelMute(state, first.id).ok, true);
  assert.equal(audioState(state).channels.find((item) => item.id === first.id).meter, 0);
  for (const mic of state.operation.audio.channels.filter((item) => item.kind === 'mic')) {
    if (!mic.mute) toggleChannelMute(state, mic.id);
  }
  assert.equal(audioState(state).onAir, false);
  assert.equal(audioState(state).reason, 'Microfone no mute');
  for (const mic of state.operation.audio.channels.filter((item) => item.kind === 'mic')) {
    if (mic.mute) toggleChannelMute(state, mic.id);
  }
  assert.equal(toggleChannelMute(state, first.id).mute, true);
  toggleChannelMute(state, first.id);
  for (const mic of state.operation.audio.channels.filter((item) => item.kind === 'mic' && item.id !== first.id)) {
    toggleChannelMute(state, mic.id);
  }
  assert.equal(changeFader(state, first.id, 0).ok, true);
  assert.equal(audioState(state).onAir, false);
  assert.equal(changeFader(state, first.id, 78).ok, true);
  assert.equal(changeMaster(state, 0).ok, true);
  assert.equal(audioState(state).onAir, false);
  assert.equal(changeMaster(state, 80).ok, true);
  assert.equal(audioState(state).onAir, true);
});

test('áudio: solo e aux têm estado próprio e afetam os medidores', () => {
  const state = session(6);
  const mic = state.operation.audio.channels.find((item) => item.kind === 'mic');
  const music = state.operation.audio.channels.find((item) => item.kind === 'music');
  assert.equal(toggleChannelSolo(state, music.id).ok, true);
  assert.equal(audioState(state).soloActive, true);
  assert.equal(audioState(state).onAir, false, 'solo na música fecha o mic');
  assert.equal(toggleChannelSolo(state, mic.id).ok, true);
  assert.equal(audioState(state).onAir, true);
  assert.equal(changeAux(state, mic.id, 65).ok, true);
  assert.equal(changeGain(state, mic.id, 1.5).ok, true);
  const channel = audioState(state).channels.find((item) => item.id === mic.id);
  assert.equal(channel.aux, 65);
  assert.equal(channel.gain, 1.5);
  assert.ok(channel.auxMeter > 0);
  assert.ok(channel.meter > 0);
  assert.equal(toggleChannelSolo(state, 'inexistente').ok, false);
});

class StubParam { constructor() { this.value = 0; } }
class StubNode {
  constructor() { this.gain = new StubParam(); this.frequency = new StubParam(); this.started = false; }
  connect() {}
  start() { this.started = true; }
}
class StubAudioContext {
  constructor() { this.destination = {}; this.resumed = false; this.suspended = false; }
  createGain() { return new StubNode(); }
  createOscillator() { return new StubNode(); }
  resume() { this.resumed = true; }
  suspend() { this.suspended = true; }
}

test('áudio efetivo: Web Audio liga nós reais de ganho e responde a mute/fader', () => {
  const state = session(6);
  assert.equal(attachWebAudio(state, null).ok, false, 'sem API não declara áudio efetivo');
  const attached = attachWebAudio(state, StubAudioContext);
  assert.equal(attached.ok, true);
  assert.equal(state.audio.engine, 'webaudio');
  assert.equal(attached.channels, state.operation.audio.channels.length);
  const mic = state.operation.audio.channels.find((item) => item.kind === 'mic');
  assert.equal(audioState(state).effectiveAudio, false, 'desligado não é efetivo');
  assert.equal(setAudioEnabled(state, true).ok, true);
  assert.equal(state.audio.ctx.resumed, true);
  assert.equal(audioState(state).effectiveAudio, true);
  assert.ok(state.audio.nodes[mic.id].gain.gain.value > 0);
  toggleChannelMute(state, mic.id);
  assert.equal(state.audio.nodes[mic.id].gain.gain.value, 0, 'mute zera o ganho real');
  toggleChannelMute(state, mic.id);
  changeFader(state, mic.id, 10);
  assert.ok(state.audio.nodes[mic.id].gain.gain.value < 0.04, 'fader change o ganho real');
  setAudioEnabled(state, false);
  assert.equal(state.audio.ctx.suspended, true);
  assert.equal(audioState(state).effectiveAudio, false);
});

test('streaming: configuração derivada da bancada com encoder, gravação e backup', () => {
  const state = session(6);
  assert.equal(state.stream.devices.encoder?.type, 'pc-encoder');
  assert.equal(state.stream.devices.recorder?.type, 'gravador-2ch');
  assert.equal(state.stream.devices.backup?.type, 'modem-4g');
  assert.equal(state.stream.config.recording, true);
  assert.equal(state.stream.config.backup, true);
  assert.equal(streamHealth(state).status, 'ready');
  assert.equal(streamHealth(state).healthy, true);
  assert.equal(configureStream(state, { bitrate: 3000, fps: 60, resolution: '720p' }).ok, true);
  assert.equal(state.stream.config.bitrate, 3000);
  assert.equal(streamHealth(state).targetBitrate, 3000);
});

test('streaming: quadro perdido degrada e reduzir bitrate recupera', () => {
  const state = session(6);
  tick(state, 0);
  startClock(state);
  assert.equal(injectStreamFault(state, 'dropped').ok, true);
  tick(state, 1000);
  assert.equal(streamHealth(state).status, 'degraded');
  assert.ok(streamHealth(state).droppedFrames > 0);
  assert.equal(recoverStream(state, 'lower-bitrate').ok, true);
  assert.equal(streamHealth(state).status, 'ready');
  assert.equal(state.stream.droppedFrames, 0);
  assert.ok(state.stream.config.bitrate < 4500);
});

test('streaming: queda de internet exige troca de backup', () => {
  const state = session(6);
  assert.equal(injectStreamFault(state, 'internet').ok, true);
  assert.equal(streamHealth(state).status, 'fail');
  assert.equal(streamHealth(state).backupActive, false);
  assert.ok(streamHealth(state).issues.join(' ').includes('Internet'));
  assert.equal(recoverStream(state, 'switch-backup').ok, true);
  assert.equal(streamHealth(state).status, 'degraded');
  assert.equal(streamHealth(state).backupActive, true);
  assert.ok(streamHealth(state).issues.join(' ').toLowerCase().includes('backup'));
});

test('streaming: falha de encoder e de áudio com recuperações específicas', () => {
  const state = session(6);
  injectStreamFault(state, 'encoder');
  assert.equal(streamHealth(state).status, 'fail');
  assert.equal(streamHealth(state).bitrate, 0);
  assert.equal(recoverStream(state, 'switch-backup').ok, false);
  assert.equal(recoverStream(state, 'restart-encoder').ok, true);
  assert.equal(streamHealth(state).status, 'ready');
  injectStreamFault(state, 'audio-missing');
  assert.equal(streamHealth(state).audioPresent, false);
  assert.equal(streamHealth(state).healthy, false);
  assert.equal(recoverStream(state, 'restore-audio').ok, true);
  assert.equal(streamHealth(state).audioPresent, true);
});

test('streaming: falhas são limitadas pelo nível e exigem recuperação correta', () => {
  const beginner = session(3);
  assert.equal(injectStreamFault(beginner, 'dropped').ok, true);
  assert.equal(injectStreamFault(beginner, 'congestion').ok, false, 'nível 3 permite uma falha');
  assert.equal(injectStreamFault(beginner, 'internet').ok, false, 'sem backup não há falha de internet');
  assert.equal(injectStreamFault(beginner, 'desconhecida').ok, false);
  assert.equal(recoverStream(beginner, 'restart-encoder').ok, false);
  assert.equal(STREAM_FAULTS.length, 5);
  assert.equal(STREAM_RECOVERIES.length, 4);
});

test('PTZ: comando aceito, limites aplicados e tally segue o programa', () => {
  const state = session(6);
  const ptz = state.sources.find((source) => source.ptz && source.available);
  const result = ptzCommand(state, ptz.id, { pan: 120, tilt: -30, zoom: 9, focus: 77 });
  assert.equal(result.ok, true);
  assert.equal(result.view.pan, 100);
  assert.equal(result.view.zoom, 8);
  assert.equal(result.view.focus, 77);
  assert.equal(ptzState(state, ptz.id).tally, false);
  dispatch(state, { type: 'preview:set', sourceId: ptz.id });
  dispatch(state, { type: 'cut' });
  ptzCommand(state, ptz.id, { pan: 0 });
  assert.equal(ptzState(state, ptz.id).tally, true, 'câmera no PGM acende tally');
  const plain = state.sources.find((source) => !source.ptz);
  assert.equal(ptzCommand(state, plain.id, { pan: 10 }).ok, false);
});

test('PTZ: presets guardam e restauram pan/tilt/zoom/foco', () => {
  const state = session(6);
  const ptz = state.sources.find((source) => source.ptz && source.available);
  ptzCommand(state, ptz.id, { pan: 42, tilt: 12, zoom: 3, focus: 60 });
  assert.equal(ptzPreset(state, ptz.id, 1, 'save').ok, true);
  ptzCommand(state, ptz.id, { pan: 0, tilt: 0, zoom: 1, focus: 50 });
  const recalled = ptzPreset(state, ptz.id, 1, 'recall');
  assert.equal(recalled.ok, true);
  assert.equal(recalled.view.pan, 42);
  assert.equal(recalled.view.focus, 60);
  assert.equal(ptzPreset(state, ptz.id, 4, 'recall').ok, false);
});

test('PTZ: avaliação de enquadramento pontua e dá dicas', () => {
  const state = session(6);
  const ptz = state.sources.find((source) => source.ptz && source.available);
  const bad = ptzFraming(state, ptz.id);
  assert.ok(bad.score < 80);
  assert.ok(bad.hints.length > 0);
  ptzCommand(state, ptz.id, bad.target);
  const good = ptzFraming(state, ptz.id);
  assert.equal(good.ok, true);
  assert.equal(good.score, 100);
  assert.equal(good.hints.length, 0);
});

test('diretor: comando chamado, corte correto e continuidade preservada', () => {
  const state = session(6);
  const cue = directorCue(state);
  assert.equal(cue.ok, true);
  const sourceId = cue.command.sourceId;
  dispatch(state, { type: 'preview:set', sourceId });
  dispatch(state, { type: 'cut' });
  assert.equal(state.operation.hits, 1);
  assert.equal(state.operation.log[0].status, 'hit');
  const continuity = directorContinuity(state);
  assert.equal(continuity.breaks, 0);
  assert.equal(continuity.score, 100);
});

test('diretor: falhas injetadas e continuidade degradada', () => {
  const state = session(6);
  assert.equal(directorFault(state, 'continuity').ok, true);
  assert.equal(directorContinuity(state).score < 100, true);
  assert.equal(directorFault(state, 'desconhecida').ok, false);
  const beginner = session(1);
  assert.equal(directorFault(beginner, 'wrong-cue').ok, false, 'nível 1 não permite falhas');
});

test('placar: resultado unificado inclui todas as frentes sem mexer na montagem', () => {
  const state = session(6);
  const first = state.sources.find((source) => source.available);
  dispatch(state, { type: 'preview:set', sourceId: first.id });
  dispatch(state, { type: 'cut' });
  setGcField(state, 'home', 'Casa');
  setGcField(state, 'away', 'Visitante');
  setGcField(state, 'score', '2 x 1');
  gcTakeIn(state);
  attachWebAudio(state, StubAudioContext);
  setAudioEnabled(state, true);
  const ptz = state.sources.find((source) => source.ptz);
  ptzCommand(state, ptz.id, levelConfig(6).scenario.framing);
  const result = sessionResult(state);
  assert.equal(result.level, 6);
  assert.equal(result.tallyMode, 'oficial');
  assert.equal(result.gcOnAir, true);
  assert.equal(result.gcCorrect, true);
  assert.equal(result.audioEffective, true);
  assert.equal(result.audioEngine, 'webaudio');
  assert.equal(result.streamStatus, 'ready');
  assert.equal(result.ptzScore, 100);
  assert.ok(result.continuityScore >= 0);
  assert.ok(result.assemblyLine.startsWith('Operação veio da montagem'));
  assert.equal(state.result, result);
});

test('sem bancada: nenhuma fonte, GC ou áudio é inventado', () => {
  const state = createStationSession({ bench: null, phase, level: 6 });
  assert.deepEqual(state.sources, []);
  assert.equal(state.gc.available, false);
  assert.equal(gcTakeIn(state).ok, false);
  assert.equal(audioState(state).onAir, false);
  assert.equal(streamHealth(state).status, 'no-signal');
  assert.equal(state.tally.mode, 'local');
});
