// Testes da Operação: fontes derivadas da bancada, CUT e comandos do diretor.
// Importa de operacao/operacao.js (que reexporta o núcleo puro) sem tocar no DOM.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CATALOG } from '../src/data/equipment.js';
import {
  sourcesFromBench,
  commandsFromRundown,
  createOperation,
  setPreview,
  cut,
  applyCommand,
  operationResult,
  parseBench,
  benchSetup,
  audioFromBench,
  audioSourcesFromBench,
  audioStatus,
  setFader,
  setMaster,
  toggleMute,
  gcFromBench,
  setGc,
  toggleGc,
  replayFromBench,
  markReplay,
  returnFromReplay,
  tallyFromBench,
  ptzFor,
  setPtz
} from '../operacao/operacao.js';

const camera = (n, type = 'cam-fixa') => ({ uid: `${type}#${n}`, type, x: 0, y: 0 });
const notebook = (n) => ({ uid: `notebook#${n}`, type: 'notebook', x: 0, y: 0 });

// Bancada de teste com energia para vários equipamentos: as tomadas do local têm 3 saídas
// cada e o mic sem fio recebe pilhas. `power:false` testa justamente a falta de energia.
function benchWith(types, { power = true } = {}) {
  const counts = {};
  const devices = [];
  const cables = [];
  const add = (type) => {
    counts[type] = (counts[type] || 0) + 1;
    const uid = `${type}#${counts[type]}`;
    devices.push({ uid, type, x: 0, y: 0 });
    return uid;
  };
  let tomada = 0;
  let port = 0;
  for (const type of types) {
    const def = CATALOG[type];
    const uid = add(type);
    // Entrada AC obrigatória ou uma das alternativas de energia (ex.: câmera PTZ AC ou PoE).
    const needsAc = def.ports.some(p => p.id === 'in-ac-1' && p.req)
      || (def.altReq || []).some(group => group.includes('in-ac-1'));
    if (power && needsAc) {
      if (port === 0) {
        tomada += 1;
        devices.push({ uid: `local-tomada#${tomada}`, type: 'local-tomada', x: 0, y: 0 });
      }
      cables.push({
        id: `ac-${uid}`,
        from: { uid: `local-tomada#${tomada}`, port: `out-ac-${port + 1}` },
        to: { uid, port: 'in-ac-1' },
        type: 'ac'
      });
      port = (port + 1) % 3;
    }
    if (power && def.ports.some(p => p.id === 'in-pilha-1' && p.req)) {
      const pilhas = add('pilhas');
      cables.push({
        id: `pilha-${uid}`,
        from: { uid: pilhas, port: 'out-pilha-1' },
        to: { uid, port: 'in-pilha-1' },
        type: 'pilha'
      });
    }
  }
  return { devices, cables };
}

// Uma tomada do local com até 3 saídas de energia; a bancada de teste não precisa de mais.
function powered(types) {
  const devices = [{ uid: 'local-tomada#1', type: 'local-tomada', x: 0, y: 0 }];
  const cables = [];
  types.forEach((type, i) => {
    // O índice é da lista, não do tipo: duas câmeras precisam de UIDs diferentes.
    const uid = `${type}#${i + 1}`;
    devices.push({ uid, type, x: 0, y: 0 });
    if (i < 3) {
      cables.push({
        id: `p${i + 1}`,
        from: { uid: 'local-tomada#1', port: `out-ac-${i + 1}` },
        to: { uid, port: 'in-ac-1' },
        type: 'ac'
      });
    }
  });
  return { devices, cables };
}

test('operação: duas câmeras na bancada viram duas fontes', () => {
  const sources = sourcesFromBench({ devices: [camera(1), camera(2)], cables: [] });
  assert.equal(sources.length, 2);
  assert.deepEqual(sources.map((s) => s.kind), ['camera', 'camera']);
  assert.equal(sources[0].label, 'Câmera 1');
  assert.equal(sources[1].label, 'Câmera 2');
  assert.equal(sources[0].deviceUid, 'cam-fixa#1');
  assert.equal(sources[0].id, 'camera:cam-fixa#1');
});

test('operação: quatro câmeras viram quatro fontes', () => {
  const sources = sourcesFromBench({
    devices: [camera(1), camera(2), camera(3), camera(4)],
    cables: []
  });
  assert.equal(sources.length, 4);
  assert.equal(sources.filter((s) => s.kind === 'camera').length, 4);
});

test('operação: sem notebook não existe fonte de slides', () => {
  const sources = sourcesFromBench({ devices: [camera(1), camera(2)], cables: [] });
  assert.equal(sources.some((s) => s.kind === 'slides'), false);
  assert.equal(sources.filter((s) => s.kind === 'camera').length, 2);
});

test('operação: notebook com energia vira fonte de slides', () => {
  const sources = sourcesFromBench(powered(['notebook']));
  const slides = sources.find((s) => s.kind === 'slides');
  assert.ok(slides);
  assert.equal(slides.deviceUid, 'notebook#1');
  assert.equal(slides.available, true);
});

test('operação: câmera sem energia fica indisponível e com motivo', () => {
  const bench = powered(['cam-fixa']);
  bench.devices.push(camera(2));
  const sources = sourcesFromBench(bench);
  assert.equal(sources.length, 2);
  assert.equal(sources[0].available, true);
  assert.equal(sources[1].available, false);
  assert.equal(sources[1].reason, 'Sem energia');
});

test('operação: bancada salva no formato { state } do jogo também é lida', () => {
  const bench = { state: { devices: [camera(1), camera(2)], cables: [] }, seen: true, difficulty: 'normal' };
  assert.equal(sourcesFromBench(bench).length, 2);
  assert.equal(parseBench(bench).devices.length, 2);
});

test('operação: bancada ausente, vazia ou inválida devolve lista vazia', () => {
  assert.deepEqual(sourcesFromBench(null), []);
  assert.deepEqual(sourcesFromBench({ devices: [], cables: [] }), []);
  assert.deepEqual(sourcesFromBench({ devices: [{ uid: 'x#1', type: 'inexistente' }], cables: [] }), []);
  assert.equal(parseBench('não é json'), null);
});

test('operação: CUT leva o preview ao program e devolve o antigo ao preview', () => {
  const sources = sourcesFromBench(powered(['cam-fixa', 'cam-fixa']));
  const operation = createOperation({ sources, commands: [] });
  assert.equal(operation.program, null);
  assert.equal(operation.preview, sources[0].id);

  // Primeiro corte: não havia program, então o preview fica no preto.
  assert.equal(cut(operation), true);
  assert.equal(operation.program, sources[0].id);
  assert.equal(operation.preview, null);

  // Segundo corte: o antigo program volta ao preview, como numa mesa real.
  assert.equal(setPreview(operation, sources[1].id), true);
  assert.equal(cut(operation), true);
  assert.equal(operation.program, sources[1].id);
  assert.equal(operation.preview, sources[0].id);
});

test('operação: fonte indisponível não entra no preview nem no corte', () => {
  const bench = powered(['cam-fixa']);
  bench.devices.push(camera(2));
  const sources = sourcesFromBench(bench);
  const operation = createOperation({ sources, commands: [] });
  assert.equal(setPreview(operation, sources[1].id), false);
  operation.preview = sources[1].id;
  assert.equal(cut(operation), false);
  assert.equal(operation.program, null);
});

test('operação: comando correto conta acerto', () => {
  const sources = sourcesFromBench(powered(['cam-fixa']));
  const operation = createOperation({
    sources,
    commands: [{ id: 'c1', sourceId: sources[0].id, label: 'Câmera 1' }]
  });
  operation.program = sources[0].id;
  applyCommand(operation);
  assert.equal(operation.hits, 1);
  assert.equal(operation.errors, 0);
  assert.equal(operation.commands[0].status, 'hit');
  assert.equal(operation.finished, true);
  assert.equal(operationResult(operation).accuracy, 100);
});

test('operação: comando errado conta erro', () => {
  const sources = sourcesFromBench(powered(['cam-fixa', 'cam-fixa']));
  const operation = createOperation({
    sources,
    commands: [{ id: 'c1', sourceId: sources[0].id, label: 'Câmera 1' }]
  });
  operation.program = sources[1].id;
  applyCommand(operation);
  assert.equal(operation.hits, 0);
  assert.equal(operation.errors, 1);
  assert.equal(operation.commands[0].status, 'error');
  assert.equal(operation.log[0].program, sources[1].id);
});

test('operação: placar calcula aproveitamento com acertos e erros', () => {
  const sources = sourcesFromBench(powered(['cam-fixa', 'cam-fixa']));
  const operation = createOperation({
    sources,
    commands: [
      { id: 'c1', sourceId: sources[0].id, label: 'Câmera 1' },
      { id: 'c2', sourceId: sources[1].id, label: 'Câmera 2' }
    ]
  });
  operation.program = sources[0].id;
  applyCommand(operation);
  operation.program = sources[0].id;
  applyCommand(operation);
  const result = operationResult(operation);
  assert.equal(result.hits, 1);
  assert.equal(result.errors, 1);
  assert.equal(result.total, 2);
  assert.equal(result.resolved, 2);
  assert.equal(result.accuracy, 50);
  assert.equal(result.finished, true);
});

test('operação: comandos do rundown usam só fontes existentes e disponíveis', () => {
  const phase = {
    rundown: [
      ['00:00', 'Cartela de abertura', 'Arte parada rodando do computador.'],
      ['00:01', 'Apresentador entra', 'Abre o evento andando pelo palco.'],
      ['00:08', 'Palestra', 'O palestrante passa slides de PowerPoint.'],
      ['00:08', '3 câmeras', 'Plano geral, close e plateia, cortando ao vivo.'],
      ['00:20', 'Vídeo de encerramento', 'Vídeo dos patrocinadores.']
    ]
  };
  const camerasOnly = commandsFromRundown(phase, sourcesFromBench(powered(['cam-fixa', 'cam-fixa'])));
  assert.ok(camerasOnly.length > 0);
  assert.equal(camerasOnly.some((c) => c.kind === 'slides'), false);
  assert.equal(camerasOnly.some((c) => c.kind === 'playback'), false);
  assert.equal(camerasOnly.every((c) => c.kind === 'camera'), true);
  // "3 câmeras" com só 2 câmeras na bancada não inventa uma terceira.
  assert.equal(camerasOnly.filter((c) => c.title === '3 câmeras').length, 2);

  const withNotebook = sourcesFromBench(powered(['cam-fixa', 'notebook']));
  const commands = commandsFromRundown(phase, withNotebook);
  assert.ok(commands.some((c) => c.kind === 'slides'));
  assert.ok(commands.some((c) => c.kind === 'playback'));
  const ids = new Set(withNotebook.map((s) => s.id));
  assert.equal(commands.every((c) => ids.has(c.sourceId)), true);
});

test('operação: fase sem bancada não gera comandos', () => {
  const phase = { rundown: [['00:00', 'Apresentador entra', 'Sem fonte montada.']] };
  assert.deepEqual(commandsFromRundown(phase, sourcesFromBench(null)), []);
  assert.deepEqual(commandsFromRundown(phase, []), []);
});

test('operação: áudio deriva mesa, microfones, stagebox e PA da bancada', () => {
  const bench = benchWith(['mesa-som', 'mic-fio', 'mic-sf', 'stagebox-analogico', 'caixa-ativa']);
  const audio = audioFromBench(bench);
  assert.equal(audio.sources.filter((s) => s.kind === 'console').length, 1);
  assert.equal(audio.sources.filter((s) => s.kind === 'mic').length, 2);
  assert.equal(audio.sources.filter((s) => s.kind === 'stagebox').length, 1);
  assert.equal(audio.sources.filter((s) => s.kind === 'pa').length, 1);
  assert.equal(audio.sources.every((s) => s.available), true);
  assert.equal(audio.micCount, 2);
  assert.equal(audio.ready, true);
  // 2 mics ativos + mesa = 2 canais de microfone + música/playback. Nada inventado.
  assert.equal(audio.channels.length, 3);
  assert.deepEqual(audio.channels.map((c) => c.kind), ['mic', 'mic', 'music']);
  assert.equal(audio.channels[2].label, 'Música / Playback');

  // Com 1 mic e mesa, o painel tem os 2 faders pedidos (mic + música).
  const oneMic = audioFromBench(benchWith(['mesa-som', 'mic-fio']));
  assert.equal(oneMic.channels.length, 2);
  assert.equal(oneMic.channels[0].label, 'Microfone 1');
  assert.equal(oneMic.channels[1].label, 'Música / Playback');

  // Sem mesa/interface não há caminho de áudio e nenhum canal é inventado.
  const noConsole = audioFromBench(benchWith(['mic-fio']));
  assert.equal(noConsole.console, null);
  assert.equal(noConsole.channels.length, 0);
  assert.equal(noConsole.ready, false);
  assert.equal(audioSourcesFromBench(benchWith(['cam-fixa'])).length, 0);
});

test('operação: áudio sem energia fica indisponível (mesa e mic sem pilha)', () => {
  const bench = benchWith(['mesa-som', 'mic-sf'], { power: false });
  const sources = audioSourcesFromBench(bench);
  const consoleSource = sources.find((s) => s.kind === 'console');
  const mic = sources.find((s) => s.kind === 'mic');
  assert.equal(consoleSource.available, false);
  assert.equal(consoleSource.reason, 'Sem energia');
  assert.equal(mic.available, false);
  assert.equal(mic.reason, 'Sem pilhas');
  const audio = audioFromBench(bench);
  assert.equal(audio.ready, false);
  assert.equal(audio.console, null);
  assert.deepEqual(audio.channels, []);
});

test('operação: programa só tem áudio com microfone e mesa ativos; faders e mute mandam', () => {
  const setup = benchSetup(benchWith(['mesa-som', 'mic-fio']));
  const operation = createOperation({ sources: setup.sources, audio: setup.audio });
  const status = audioStatus(operation);
  assert.equal(status.ready, true);
  assert.equal(status.onAir, true);
  assert.ok(status.level > 0);

  const mic = operation.audio.channels.find((c) => c.kind === 'mic');
  assert.equal(setFader(operation, mic.id, 0), true);
  assert.equal(audioStatus(operation).onAir, false, 'fader do mic no zero corta o áudio');
  assert.equal(setFader(operation, mic.id, 90), true);
  assert.equal(setMaster(operation, 0), true);
  assert.equal(audioStatus(operation).reason, 'Master no zero');
  assert.equal(setMaster(operation, 80), true);
  assert.equal(toggleMute(operation, mic.id), true);
  assert.equal(audioStatus(operation).onAir, false, 'mic no mute corta o áudio');
  assert.equal(audioStatus(operation).reason, 'Microfone no mute');
  assert.equal(toggleMute(operation, mic.id), false);
  assert.equal(audioStatus(operation).onAir, true);

  // Mesa sem energia: o PGM fica sem áudio mesmo com microfone ativo na bancada.
  const noPower = createOperation({
    sources: setup.sources,
    audio: audioFromBench(benchWith(['mesa-som', 'mic-fio'], { power: false }))
  });
  assert.equal(audioStatus(noPower).onAir, false);
  assert.equal(audioStatus(noPower).reason, 'Sem mesa de som na montagem');
});

test('operação: GC exige gerador ativo e não vira fonte de vídeo', () => {
  const noGc = benchWith(['cam-fixa']);
  assert.equal(gcFromBench(noGc).available, false);
  assert.equal(sourcesFromBench(noGc).some((s) => s.kind === 'graphics'), false);
  const noGcOperation = createOperation({ sources: sourcesFromBench(noGc), gc: gcFromBench(noGc) });
  assert.equal(toggleGc(noGcOperation, true), false);

  const withGc = benchWith(['cam-fixa', 'gerador-caracteres']);
  assert.equal(gcFromBench(withGc).available, true);
  // GC é overlay do PGM: não entra no multiview.
  assert.equal(sourcesFromBench(withGc).some((s) => s.kind === 'graphics'), false);
  const operation = createOperation({ sources: sourcesFromBench(withGc), gc: gcFromBench(withGc) });
  assert.equal(toggleGc(operation, true), false, 'sem nome/função não liga');
  assert.equal(setGc(operation, { name: 'Marina Costa', role: 'Apresentadora' }), true);
  assert.equal(toggleGc(operation, true), true);
  assert.equal(operation.gc.active, true);
  assert.equal(operation.gc.used, true);
  assert.equal(toggleGc(operation, false), true);
  assert.equal(operation.gc.active, false);
  assert.equal(operation.gc.used, true, 'usado uma vez fica no resultado');

  // Gerador existe, mas sem energia: botão indisponível.
  assert.equal(gcFromBench(benchWith(['gerador-caracteres'], { power: false })).available, false);
});

test('operação: replay exige servidor ativo e o clipe toca uma vez e volta', () => {
  const noReplay = benchWith(['cam-fixa', 'cam-fixa']);
  assert.equal(replayFromBench(noReplay).available, false);
  // Servidor existe, mas sem energia: continua indisponível.
  assert.equal(replayFromBench(benchWith(['servidor-replay'], { power: false })).available, false);
  const withoutServer = createOperation({
    sources: sourcesFromBench(noReplay),
    replay: replayFromBench(noReplay)
  });
  assert.equal(markReplay(withoutServer), false);

  const bench = benchWith(['cam-fixa', 'cam-fixa', 'servidor-replay']);
  const sources = sourcesFromBench(bench);
  // O servidor não vira fonte fixa do multiview: a fonte replay nasce do clipe marcado.
  assert.equal(sources.some((s) => s.kind === 'replay'), false);
  const operation = createOperation({ sources, replay: replayFromBench(bench) });
  assert.equal(operation.replay.available, true);
  assert.equal(setPreview(operation, sources[0].id), true);
  assert.equal(cut(operation), true);
  assert.equal(operation.replay.lastCut, sources[0].id);

  assert.equal(markReplay(operation), true);
  const clip = operation.sources.find((s) => s.id === 'replay:clip');
  assert.ok(clip);
  assert.equal(clip.kind, 'replay');
  assert.equal(operation.preview, 'replay:clip');
  assert.equal(operation.replay.clip.sourceId, sources[0].id);

  assert.equal(cut(operation), true);
  assert.equal(operation.program, 'replay:clip');
  assert.equal(operation.replay.plays, 1);
  assert.equal(operation.replay.returnTo, sources[0].id);
  assert.equal(returnFromReplay(operation), true);
  assert.equal(operation.program, sources[0].id);
  assert.equal(operation.replay.returnTo, null);
  assert.equal(returnFromReplay(operation), false);
});

test('operação: PTZ só aparece e responde em câmera PTZ', () => {
  const sources = sourcesFromBench(benchWith(['cam-ptz-ndi', 'cam-fixa']));
  assert.equal(sources[0].ptz, true);
  assert.equal(sources[1].ptz, false);
  const operation = createOperation({ sources });
  assert.equal(setPtz(operation, sources[0].id, { pan: 150, tilt: -140, zoom: 9 }), true);
  assert.deepEqual(ptzFor(operation, sources[0].id), { pan: 100, tilt: -100, zoom: 8 });
  assert.equal(setPtz(operation, sources[1].id, { pan: 20 }), false);
  assert.deepEqual(ptzFor(operation, sources[1].id), { pan: 0, tilt: 0, zoom: 1 });
  // Câmera PTZ sem energia não aceita ajuste.
  const off = createOperation({
    sources: sourcesFromBench(benchWith(['cam-ptz-ndi'], { power: false }))
  });
  assert.equal(off.sources[0].available, false);
  assert.equal(setPtz(off, off.sources[0].id, { pan: 10 }), false);
});

test('operação: tally é oficial só com central ativa; sem ela o NO AR é local', () => {
  assert.equal(tallyFromBench(benchWith(['cam-fixa'])).official, false);
  assert.equal(tallyFromBench(benchWith(['cam-fixa', 'tally-controller'])).official, true);
  assert.equal(tallyFromBench(benchWith(['tally-controller'], { power: false })).official, false);

  const official = createOperation({
    sources: sourcesFromBench(benchWith(['tally-controller'])),
    tally: tallyFromBench(benchWith(['tally-controller']))
  });
  assert.equal(official.tally.official, true);
  assert.equal(operationResult(official).tallyMode, 'oficial');

  const local = createOperation({
    sources: sourcesFromBench(benchWith(['cam-fixa'])),
    tally: tallyFromBench(benchWith(['cam-fixa']))
  });
  assert.equal(local.tally.official, false);
  assert.equal(operationResult(local).tallyMode, 'local');
});

test('operação: resultado inclui perdidos, GC, replay, áudio, tally e origem da montagem', () => {
  const bench = benchWith([
    'cam-fixa', 'cam-fixa', 'mesa-som', 'mic-fio',
    'gerador-caracteres', 'servidor-replay', 'tally-controller'
  ]);
  const setup = benchSetup(bench);
  const operation = createOperation({
    sources: setup.sources,
    commands: [
      { id: 'c1', sourceId: setup.sources[0].id, label: 'Câmera 1' },
      { id: 'c2', sourceId: setup.sources[1].id, label: 'Câmera 2' }
    ],
    audio: setup.audio,
    gc: setup.gc,
    replay: setup.replay,
    tally: setup.tally
  });

  setGc(operation, { name: 'Paulo Reis', role: 'Convidado' });
  toggleGc(operation, true);
  setPreview(operation, setup.sources[0].id);
  cut(operation);
  markReplay(operation);
  cut(operation);
  // O comando esperava a câmera 1, mas o replay está no ar: conta erro e o outro fica perdido.
  applyCommand(operation);

  const result = operationResult(operation);
  assert.equal(result.total, 2);
  assert.equal(result.hits, 0);
  assert.equal(result.errors, 1);
  assert.equal(result.resolved, 1);
  assert.equal(result.missed, 1);
  assert.equal(result.pending, 1);
  assert.equal(result.gcUsed, true);
  assert.equal(result.replayUsed, true);
  assert.equal(result.audioOnAir, true);
  assert.equal(result.audioChannels, 2);
  assert.equal(result.sourceCount, 2, 'GC, replay e áudio não entram na contagem de vídeo');
  assert.equal(result.tallyMode, 'oficial');
  assert.match(result.assemblyLine, /Operação veio da montagem/);
  assert.match(result.assemblyLine, /2 fontes/);
  assert.equal(result.finished, false);
});
