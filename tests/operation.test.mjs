// Testes da Operação: fontes derivadas da bancada, CUT e comandos do diretor.
// Importa de operacao/operacao.js (que reexporta o núcleo puro) sem tocar no DOM.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  sourcesFromBench,
  commandsFromRundown,
  createOperation,
  setPreview,
  cut,
  applyCommand,
  operationResult,
  parseBench
} from '../operacao/operacao.js';

const camera = (n, type = 'cam-fixa') => ({ uid: `${type}#${n}`, type, x: 0, y: 0 });
const notebook = (n) => ({ uid: `notebook#${n}`, type: 'notebook', x: 0, y: 0 });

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
