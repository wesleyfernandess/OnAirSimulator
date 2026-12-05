#!/usr/bin/env node
// Gera o bundle do motor oficial usado pelas Edge Functions do Supabase.
//
// Problema que este script resolve: a Edge Function `submit-run` precisa validar uma
// bancada com o MESMO motor do jogo (catálogo, fases, soluções de referência e graph.js).
// Em vez de manter uma segunda cópia manual das regras, o script copia os módulos puros
// de `src/` para `supabase/functions/_shared/`, preservando os imports relativos, e grava
// um `manifest.json` com o SHA-256 de cada arquivo de origem.
//
// Uso:
//   node tools/homologacao/build-edge-engine.mjs          # (re)gera o bundle
//   node tools/homologacao/build-edge-engine.mjs --check  # só valida; falha se estiver velho
//
// O bundle é determinístico em conteúdo (o manifest tem `generated_at`, mas o --check
// compara o resto). Nenhum segredo, URL ou credencial é copiado: só os módulos de dados
// e o motor puro.

import { createHash } from 'node:crypto';
import {
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join, posix } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const SHARED_DIR = join(ROOT, 'supabase', 'functions', '_shared');
const BUNDLE_VERSION = '1.0.0';

// source (relativo à raiz) -> destino (relativo a _shared, sempre POSIX).
// A ordem preserva os imports relativos do jogo:
//   engine/graph.js   importa ../data/ports.js
//   data/equipment.js importa ./ports.js e ./taxonomy.js
//   data/briefings.js importa ./intro.js, ./operator.js, ./sports.js, ./campaign2.js e ./campaign3.js
const MODULES = [
  { source: 'src/data/ports.js', dest: 'data/ports.js' },
  { source: 'src/data/taxonomy.js', dest: 'data/taxonomy.js' },
  { source: 'src/data/roles.js', dest: 'data/roles.js' },
  { source: 'src/data/intro.js', dest: 'data/intro.js' },
  { source: 'src/data/operator.js', dest: 'data/operator.js' },
  { source: 'src/data/sports.js', dest: 'data/sports.js' },
  { source: 'src/data/campaign2.js', dest: 'data/campaign2.js' },
  { source: 'src/data/campaign3.js', dest: 'data/campaign3.js' },
  { source: 'src/data/campaign4.js', dest: 'data/campaign4.js' },
  { source: 'src/data/campaign5.js', dest: 'data/campaign5.js' },
  { source: 'src/data/campaign6.js', dest: 'data/campaign6.js' },
  { source: 'src/data/campaign7.js', dest: 'data/campaign7.js' },
  { source: 'src/data/briefings.js', dest: 'data/briefings.js' },
  { source: 'src/data/solutions.js', dest: 'data/solutions.js' },
  { source: 'src/data/solutions-campaign4.js', dest: 'data/solutions-campaign4.js' },
  { source: 'src/data/solutions-campaign5.js', dest: 'data/solutions-campaign5.js' },
  { source: 'src/data/solutions-campaign6.js', dest: 'data/solutions-campaign6.js' },
  { source: 'src/data/solutions-campaign7.js', dest: 'data/solutions-campaign7.js' },
  { source: 'src/data/equipment.js', dest: 'data/equipment.js' },
  { source: 'src/data/equipment-extra-a.js', dest: 'data/equipment-extra-a.js' },
  { source: 'src/data/equipment-extra-b.js', dest: 'data/equipment-extra-b.js' },
  { source: 'src/data/equipment-extra-c.js', dest: 'data/equipment-extra-c.js' },
  { source: 'src/data/equipment-art.js', dest: 'data/equipment-art.js' },
  { source: 'src/engine/graph.js', dest: 'engine/graph.js' },
];

const PHASE_MODULES = [
  'data/intro.js',
  'data/operator.js',
  'data/sports.js',
  'data/campaign2.js',
  'data/campaign3.js',
  'data/campaign4.js',
  'data/campaign5.js',
  'data/campaign6.js',
  'data/campaign7.js',
  'data/briefings.js',
];

const ENTRY_EXPORTS = [
  'CATALOG',
  'PORTS',
  'ALL_PHASES',
  'BRIEFINGS',
  'DIFFICULTIES',
  'DEFAULT_DIFFICULTY',
  'recommendedDifficulty',
  'REFERENCES',
  'ALTERNATIVES',
  'evaluate',
  'bill',
  'stars',
  'findProblem',
  'canConnect',
  'applyDifficulty',
  'computeActive',
  'onAir',
  'levelFor',
  'applyResult',
  'programOutput',
  'previewOutput',
  'switcherInputs',
  'matrixRoute',
  'channelMap',
  'selectedInput',
  'encoderOutput',
  'protocolOf',
  'PROTOCOLS',
  'networkWarnings',
  'powerBudget',
  'cableLimit',
  'CABLE_LIMITS',
  'lengthProblems',
];

const sha256 = (value) => createHash('sha256').update(value).digest('hex');
const toPosix = (value) => value.split('\\').join('/');

function read(relative) {
  return readFileSync(join(ROOT, relative));
}

function readText(relative) {
  return readFileSync(join(ROOT, relative), 'utf8');
}

// Garante que todo import relativo dos módulos copiados resolve DENTRO do bundle.
// Se alguém adicionar um import novo em src/data ou src/engine, o script falha em vez
// de gerar um bundle quebrado que só explodiria em produção.
function assertBundleClosure() {
  const destSet = new Set(MODULES.map((module) => module.dest));
  const problems = [];
  for (const module of MODULES) {
    const source = readText(module.source);
    for (const match of source.matchAll(/from\s+['"]([^'"]+)['"]/g)) {
      const specifier = match[1];
      if (!specifier.startsWith('.')) continue;
      const resolved = posix.normalize(posix.join(posix.dirname(module.dest), specifier));
      if (!destSet.has(resolved)) {
        problems.push(`${module.dest}: import "${specifier}" fora do bundle (${resolved})`);
      }
    }
  }
  if (problems.length) {
    throw new Error(
      'Bundle incompleto. Atualize MODULES em tools/homologacao/build-edge-engine.mjs:\n  ' +
        problems.join('\n  '),
    );
  }
}

function expectedManifest() {
  const modules = {};
  for (const module of MODULES) {
    const bytes = read(module.source);
    modules[module.dest] = {
      source: module.source,
      sha256: sha256(bytes),
      bytes: bytes.length,
    };
  }

  const phasesBytes = Buffer.concat(
    PHASE_MODULES.map((dest) => read(MODULES.find((m) => m.dest === dest).source)),
  );
  const bundleSha256 = sha256(
    Object.entries(modules)
      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
      .map(([dest, info]) => dest + ':' + info.sha256)
      .join('\n'),
  );

  return {
    generator: 'tools/homologacao/build-edge-engine.mjs',
    bundle: 'onair-edge-engine',
    bundle_version: BUNDLE_VERSION,
    entry: 'index.js',
    verify: 'verify.js',
    modules,
    exports: ENTRY_EXPORTS,
    hashes: {
      catalog: modules['data/equipment.js'].sha256,
      phases: sha256(phasesBytes),
      engine: modules['engine/graph.js'].sha256,
      bundle: bundleSha256,
    },
  };
}

function manifestComparable(manifest) {
  const copy = JSON.parse(JSON.stringify(manifest));
  delete copy.generated_at;
  return copy;
}

function generateEntry(manifest) {
  const lines = [
    '// Gerado por tools/homologacao/build-edge-engine.mjs. NÃO edite à mão.',
    '// Ponto único de entrada do motor oficial embarcado nas Edge Functions.',
    '// Os módulos abaixo são cópias byte a byte de src/ (ver manifest.json).',
    '',
    `export const BUNDLE_VERSION = ${JSON.stringify(manifest.bundle_version)};`,
    `export const BUNDLE_SHA256 = ${JSON.stringify(manifest.hashes.bundle)};`,
    `export const CATALOG_SHA256 = ${JSON.stringify(manifest.hashes.catalog)};`,
    `export const PHASES_SHA256 = ${JSON.stringify(manifest.hashes.phases)};`,
    '',
    "export { PORTS } from './data/ports.js';",
    "export { CATALOG } from './data/equipment.js';",
    "export {\n  ALL_PHASES,\n  BRIEFINGS,\n  DIFFICULTIES,\n  DEFAULT_DIFFICULTY,\n  recommendedDifficulty,\n} from './data/briefings.js';",
    "export { REFERENCES, ALTERNATIVES } from './data/solutions.js';",
    "export {\n  evaluate,\n  bill,\n  stars,\n  findProblem,\n  canConnect,\n  applyDifficulty,\n  computeActive,\n  onAir,\n  levelFor,\n  applyResult,\n} from './engine/graph.js';",
    '',
  ];
  return lines.join('\n');
}

// Implementação da verificação oficial. Fica num módulo gerado para que a Edge Function
// (Deno) e o teste local (Node) rodem exatamente o mesmo código, sem segunda cópia manual
// das regras do motor.
function generateVerify() {
  return `// Gerado por tools/homologacao/build-edge-engine.mjs. NÃO edite à mão.
// Verificação oficial de uma submissão usando o MESMO motor do jogo (bundle _shared).
//
// Contrato: verifySubmission(run, bench, difficulty) -> { verified, reason, result }
//   run        = { phase_id, metrics?: { mistakes? } }
//   bench      = { devices: [{ uid, type, x?, y? }], cables: [{ id?, from:{uid,port}, to:{uid,port}, type }] }
//   difficulty = 'facil' | 'normal' | 'profissional'
//
// Regras: só marca verified:true quando TODOS os requisitos do briefing passam (allOk)
// e o motor não encontra nenhum problema restante (findProblem === null). Custo, lucro e
// estrelas são recalculados no servidor; nada de stars/xp/money do cliente é usado.

import {
  CATALOG,
  PORTS,
  ALL_PHASES,
  DIFFICULTIES,
  DEFAULT_DIFFICULTY,
  REFERENCES,
  evaluate,
  bill,
  stars,
  findProblem,
  canConnect,
  applyDifficulty,
} from './index.js';

const own = (object, key) => Object.prototype.hasOwnProperty.call(object, key);

const isShortString = (value) =>
  typeof value === 'string' && value.length >= 1 && value.length <= 64;

const reject = (reason, extra) => ({
  verified: false,
  reason,
  result: Object.assign({ verified: false, reason }, extra || {}),
});

const normalizeDifficulty = (id) =>
  DIFFICULTIES.some((difficulty) => difficulty.id === id) ? id : DEFAULT_DIFFICULTY;

const portKey = (ref) => JSON.stringify([ref.uid, ref.port]);

export function verifySubmission(run, bench, difficulty) {
  const phaseId = run && typeof run.phase_id === 'string' ? run.phase_id : '';
  const phase = ALL_PHASES.find((item) => item.id === phaseId);
  if (!phase) return reject('phase_not_found', { phase_id: phaseId || null });

  const difficultyId = normalizeDifficulty(difficulty);
  const briefing = applyDifficulty(
    phase,
    DIFFICULTIES.find((item) => item.id === difficultyId),
  );

  if (
    !bench ||
    typeof bench !== 'object' ||
    Array.isArray(bench) ||
    !Array.isArray(bench.devices) ||
    !Array.isArray(bench.cables)
  ) {
    return reject('invalid_bench', { phase_id: phase.id });
  }

  // 1. Equipamentos: UID único e tipo existente no catálogo oficial.
  const deviceType = new Map();
  const devices = [];
  for (const raw of bench.devices) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      return reject('invalid_device', { phase_id: phase.id });
    }
    if (!isShortString(raw.uid) || !isShortString(raw.type)) {
      return reject('invalid_device', { phase_id: phase.id });
    }
    if (deviceType.has(raw.uid)) {
      return reject('duplicate_device_uid', { phase_id: phase.id, uid: raw.uid });
    }
    if (!own(CATALOG, raw.type)) {
      return reject('unknown_device_type', { phase_id: phase.id, uid: raw.uid, type: raw.type });
    }
    deviceType.set(raw.uid, raw.type);
    const device = { uid: raw.uid, type: raw.type };
    if (Number.isFinite(raw.x)) device.x = raw.x;
    if (Number.isFinite(raw.y)) device.y = raw.y;
    devices.push(device);
  }

  // 2. Cabos: portas existentes, saída -> entrada, mesmo tipo, uma ligação por porta e
  //    veredito do próprio canConnect do motor (mesma função usada pelo jogo).
  const usedPorts = new Set();
  const state = { devices, cables: [] };
  const running = { devices, cables: [] };

  for (let index = 0; index < bench.cables.length; index += 1) {
    const raw = bench.cables[index];
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      return reject('invalid_cable', { phase_id: phase.id, index });
    }
    const from = raw.from;
    const to = raw.to;
    if (
      !from ||
      typeof from !== 'object' ||
      Array.isArray(from) ||
      !to ||
      typeof to !== 'object' ||
      Array.isArray(to)
    ) {
      return reject('invalid_cable', { phase_id: phase.id, index });
    }
    if (
      !isShortString(from.uid) ||
      !isShortString(from.port) ||
      !isShortString(to.uid) ||
      !isShortString(to.port)
    ) {
      return reject('invalid_cable', { phase_id: phase.id, index });
    }
    if (!deviceType.has(from.uid)) {
      return reject('unknown_device_uid', { phase_id: phase.id, uid: from.uid });
    }
    if (!deviceType.has(to.uid)) {
      return reject('unknown_device_uid', { phase_id: phase.id, uid: to.uid });
    }

    const fromDef = CATALOG[deviceType.get(from.uid)];
    const toDef = CATALOG[deviceType.get(to.uid)];
    const fromPort = fromDef.ports.find((port) => port.id === from.port);
    const toPort = toDef.ports.find((port) => port.id === to.port);
    if (!fromPort) {
      return reject('unknown_port', { phase_id: phase.id, uid: from.uid, port: from.port });
    }
    if (!toPort) {
      return reject('unknown_port', { phase_id: phase.id, uid: to.uid, port: to.port });
    }
    if (fromPort.dir !== 'out' || toPort.dir !== 'in') {
      return reject('invalid_direction', {
        phase_id: phase.id,
        index,
        from_dir: fromPort.dir,
        to_dir: toPort.dir,
      });
    }
    if (fromPort.type !== toPort.type) {
      return reject('port_type_mismatch', {
        phase_id: phase.id,
        index,
        from: fromPort.type,
        to: toPort.type,
      });
    }
    if (typeof raw.type !== 'string' || raw.type !== fromPort.type) {
      return reject('cable_type_mismatch', {
        phase_id: phase.id,
        index,
        cable: typeof raw.type === 'string' ? raw.type : null,
        port: fromPort.type,
      });
    }
    if (!own(PORTS, raw.type)) {
      return reject('unknown_cable_type', { phase_id: phase.id, index, cable: raw.type });
    }

    const fromKey = portKey(from);
    const toKey = portKey(to);
    if (usedPorts.has(fromKey) || usedPorts.has(toKey)) {
      return reject('port_already_used', { phase_id: phase.id, index });
    }

    const connection = canConnect(
      CATALOG,
      running,
      { uid: from.uid, port: from.port },
      { uid: to.uid, port: to.port },
    );
    if (!connection.ok) {
      return reject('can_connect_failed', {
        phase_id: phase.id,
        index,
        detail: connection.reason || 'invalid',
      });
    }

    usedPorts.add(fromKey);
    usedPorts.add(toKey);
    const cable = {
      id: isShortString(raw.id) ? raw.id : 'c' + index,
      from: { uid: from.uid, port: from.port },
      to: { uid: to.uid, port: to.port },
      type: raw.type,
    };
    state.cables.push(cable);
    running.cables.push(cable);
  }

  // 3. Avaliação no estado real, com o briefing já ajustado pela dificuldade.
  const evaluation = evaluate(CATALOG, state, briefing);
  const problem = findProblem(CATALOG, state, briefing);
  const cost = bill(CATALOG, state).total;

  // Custo de referência vem da solução oficial da fase; o cliente nunca informa custo.
  const reference = REFERENCES[phase.id];
  const refCost = typeof reference === 'function' ? bill(CATALOG, reference()).total : null;

  // mistakes é uma métrica de processo auto-relatada. Ela só pode DIMINUIR as estrelas,
  // nunca aumentar; é limitada a inteiro >= 0. XP/dinheiro nunca vêm do cliente.
  const reportedMistakes =
    run && run.metrics && Number.isFinite(run.metrics.mistakes)
      ? Math.max(0, Math.floor(run.metrics.mistakes))
      : 0;

  const grade = stars(CATALOG, state, briefing, { refCost, mistakes: reportedMistakes });

  const result = {
    verified: false,
    phase_id: phase.id,
    difficulty: difficultyId,
    stars: grade.stars,
    on_air: grade.onAir,
    within_budget: grade.withinBudget,
    efficient: grade.efficient,
    cost: grade.cost,
    budget: grade.budget,
    profit: grade.profit,
    ref_cost: refCost,
    mistakes: reportedMistakes,
    requirements: evaluation.reqs.map((req) => ({
      id: req.id,
      ok: req.ok,
      detail: req.detail,
    })),
    problem: problem ? { kind: problem.kind, msg: problem.msg } : null,
  };

  result.verified = evaluation.allOk && problem === null;

  if (!evaluation.allOk) {
    return { verified: false, reason: 'requirements_failed', result };
  }
  if (problem !== null) {
    return { verified: false, reason: 'problem_remaining', result };
  }
  return { verified: true, reason: null, result };
}

export default verifySubmission;
`;
}

function generateReadme(manifest) {
  return [
    '# Bundle do motor oficial (gerado)',
    '',
    'Esta pasta é gerada por `node tools/homologacao/build-edge-engine.mjs`.',
    'Não edite os arquivos à mão: rode o script e versione o resultado.',
    '',
    'Arquivos:',
    '- `manifest.json`: SHA-256 de cada arquivo de origem em `src/`.',
    '- `index.js`: ponto único de entrada (catálogo, fases, soluções e motor).',
    '- `verify.js`: verificação de submissão compartilhada por Deno e Node.',
    '- `data/` e `engine/`: cópias byte a byte dos módulos puros do jogo.',
    '',
    `Versão do bundle: ${manifest.bundle_version}`,
    `Hash do bundle: ${manifest.hashes.bundle}`,
    '',
  ].join('\n');
}

function build() {
  assertBundleClosure();
  const manifest = {
    generated_at: new Date().toISOString(),
    ...expectedManifest(),
  };

  rmSync(SHARED_DIR, { recursive: true, force: true });
  mkdirSync(SHARED_DIR, { recursive: true });

  for (const module of MODULES) {
    const dest = join(SHARED_DIR, ...module.dest.split('/'));
    mkdirSync(dirname(dest), { recursive: true });
    writeFileSync(dest, read(module.source));
  }

  writeFileSync(join(SHARED_DIR, 'index.js'), generateEntry(manifest), 'utf8');
  writeFileSync(join(SHARED_DIR, 'verify.js'), generateVerify(), 'utf8');
  writeFileSync(join(SHARED_DIR, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n', 'utf8');
  writeFileSync(join(SHARED_DIR, 'README.md'), generateReadme(manifest), 'utf8');

  console.log(
    `bundle ${manifest.bundle_version} gerado em supabase/functions/_shared ` +
      `(${MODULES.length} módulos, sha256 ${manifest.hashes.bundle.slice(0, 12)}…)`,
  );
  return manifest;
}

function check() {
  assertBundleClosure();
  const manifestPath = join(SHARED_DIR, 'manifest.json');
  if (!existsSync(manifestPath)) {
    throw new Error('manifest.json ausente: rode o build antes.');
  }
  const current = JSON.parse(readFileSync(manifestPath, 'utf8'));
  const expected = expectedManifest();
  if (JSON.stringify(manifestComparable(current)) !== JSON.stringify(manifestComparable(expected))) {
    throw new Error('manifest.json desatualizado: rode node tools/homologacao/build-edge-engine.mjs');
  }

  const required = ['index.js', 'verify.js', 'README.md'];
  for (const file of required) {
    if (!existsSync(join(SHARED_DIR, file))) {
      throw new Error(`arquivo gerado ausente em _shared: ${file}`);
    }
  }

  for (const module of MODULES) {
    const destPath = join(SHARED_DIR, ...module.dest.split('/'));
    if (!existsSync(destPath)) {
      throw new Error(`cópia ausente no bundle: ${module.dest}`);
    }
    const expectedBytes = read(module.source);
    const actualBytes = readFileSync(destPath);
    if (!expectedBytes.equals(actualBytes)) {
      throw new Error(`cópia divergente de src/: ${module.dest}`);
    }
  }

  console.log('bundle em dia: manifest, cópias e entrada conferem com src/.');
}

try {
  const args = process.argv.slice(2);
  if (args.includes('--check')) check();
  else build();
} catch (error) {
  console.error(String(error && error.message ? error.message : error));
  process.exitCode = 1;
}
