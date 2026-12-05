// Prova local (Node, sem Deno) de que o bundle embarcado para as Edge Functions existe,
// confere com `src/` pelo manifest e verifica submissões com o MESMO motor do jogo.
//
// Rode com: node --test tests/edge-engine.test.mjs
// O teste NÃO cria projeto Supabase, NÃO usa rede e NÃO depende de variáveis de ambiente.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const buildScript = join(root, 'tools', 'homologacao', 'build-edge-engine.mjs');
const sharedDir = join(root, 'supabase', 'functions', '_shared');
const manifestPath = join(sharedDir, 'manifest.json');
const indexPath = join(sharedDir, 'index.js');
const verifyPath = join(sharedDir, 'verify.js');
const node = process.execPath;

const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex');
const clone = (value) => JSON.parse(JSON.stringify(value));

// Num checkout limpo o bundle pode não existir ainda. Gera uma vez; nos demais testes
// o --check prova que o que está versionado corresponde a src/.
if (!existsSync(indexPath) || !existsSync(verifyPath) || !existsSync(manifestPath)) {
  execFileSync(node, [buildScript], { cwd: root, stdio: 'pipe' });
}

const cacheBust = '?test=' + Date.now();
const engine = await import(pathToFileURL(indexPath).href + cacheBust);
const { verifySubmission } = await import(pathToFileURL(verifyPath).href + cacheBust);
const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));

function walk(directory) {
  const files = [];
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const full = join(directory, entry.name);
    if (entry.isDirectory()) files.push(...walk(full));
    else files.push(full);
  }
  return files;
}

const reference = (id) => engine.REFERENCES[id]();

test('bundle gerado existe e o manifest confere com os arquivos de origem', () => {
  // O --check não escreve nada; falha se o bundle estiver velho ou uma cópia divergir.
  execFileSync(node, [buildScript, '--check'], { cwd: root, stdio: 'pipe' });

  assert.equal(manifest.generator, 'tools/homologacao/build-edge-engine.mjs');
  assert.equal(manifest.bundle, 'onair-edge-engine');
  assert.ok(manifest.bundle_version);
  assert.ok(manifest.modules && Object.keys(manifest.modules).length >= 12);

  for (const [dest, info] of Object.entries(manifest.modules)) {
    const sourcePath = join(root, ...info.source.split('/'));
    const destPath = join(sharedDir, ...dest.split('/'));
    assert.ok(existsSync(sourcePath), `origem ausente: ${info.source}`);
    assert.ok(existsSync(destPath), `cópia ausente: ${dest}`);

    const sourceBytes = readFileSync(sourcePath);
    const destBytes = readFileSync(destPath);
    assert.equal(sha256(sourceBytes), info.sha256, `sha256 divergente: ${dest}`);
    assert.ok(sourceBytes.equals(destBytes), `cópia não é byte a byte: ${dest}`);
  }

  assert.equal(sha256(readFileSync(join(root, ...manifest.modules['data/equipment.js'].source.split('/')))), manifest.hashes.catalog);
  assert.equal(engine.BUNDLE_SHA256, manifest.hashes.bundle);
  assert.equal(engine.CATALOG_SHA256, manifest.hashes.catalog);
});

test('o bundle exporta o motor completo usado pela Edge Function', () => {
  for (const name of [
    'CATALOG',
    'ALL_PHASES',
    'REFERENCES',
    'evaluate',
    'bill',
    'stars',
    'findProblem',
    'canConnect',
  ]) {
    assert.ok(name in engine, `export ausente no bundle: ${name}`);
  }
  assert.equal(typeof engine.evaluate, 'function');
  assert.equal(typeof engine.bill, 'function');
  assert.equal(typeof engine.stars, 'function');
  assert.equal(typeof engine.findProblem, 'function');
  assert.equal(typeof engine.canConnect, 'function');
  assert.ok(engine.ALL_PHASES.length >= 42, 'fases oficiais não foram embarcadas');
  assert.equal(engine.ALL_PHASES.length, Object.keys(engine.REFERENCES).length);
});

test('a referência de uma fase real passa e retorna verified true', () => {
  const phase = engine.ALL_PHASES.find((item) => item.id === 'f1-forum');
  assert.ok(phase, 'fase f1-forum existe');

  const verdict = verifySubmission({ phase_id: phase.id }, reference(phase.id), 'normal');
  assert.equal(verdict.verified, true);
  assert.equal(verdict.reason, null);
  assert.equal(verdict.result.verified, true);
  assert.equal(verdict.result.phase_id, phase.id);
  assert.equal(verdict.result.problem, null);
  assert.ok(verdict.result.cost > 0);
  assert.equal(verdict.result.budget, phase.budget);
  assert.ok(verdict.result.stars >= 1 && verdict.result.stars <= 3);
  assert.ok(verdict.result.requirements.every((req) => req.ok));
});

test('todas as fases oficiais passam com a solução de referência', () => {
  for (const phase of engine.ALL_PHASES) {
    const verdict = verifySubmission({ phase_id: phase.id }, reference(phase.id), 'normal');
    assert.equal(verdict.verified, true, `${phase.id}: ${verdict.reason}`);
    assert.equal(verdict.reason, null, phase.id);
  }
});

test('estrelas são recalculadas no servidor, sem confiar em stars/xp/money do cliente', () => {
  const phase = engine.ALL_PHASES.find((item) => item.id === 'f1-forum');
  const ref = reference(phase.id);

  // Cliente tenta forçar resultado; a bancada válida continua valendo o que o motor diz.
  const honest = verifySubmission(
    { phase_id: phase.id, stars: 0, xp: 0, money: 0 },
    ref,
    'normal',
  );
  const forged = verifySubmission(
    { phase_id: phase.id, stars: 3, xp: 999999, money: 999999 },
    ref,
    'normal',
  );
  assert.equal(forged.result.stars, honest.result.stars);
  assert.equal(forged.result.cost, honest.result.cost);
  assert.equal(forged.result.profit, honest.result.profit);

  // Erros de conexão auto-relatados acima da tolerância derrubam a 3ª estrela.
  const withMistakes = verifySubmission(
    { phase_id: phase.id, metrics: { mistakes: 999 } },
    ref,
    'normal',
  );
  assert.equal(withMistakes.verified, true);
  assert.equal(withMistakes.result.stars, 2);
});

test('montagem adulterada, porta errada, equipamento inexistente e UID duplicado são rejeitados', () => {
  const phase = engine.ALL_PHASES.find((item) => item.id === 'f1-forum');
  const base = () => clone(reference(phase.id));

  // 1. Sem o cabo de rede para a internet: a bancada tem tudo, mas nada vai ao ar.
  const tampered = base();
  tampered.cables = tampered.cables.filter((cable) => cable.type !== 'rj45');
  const noAir = verifySubmission({ phase_id: phase.id }, tampered, 'normal');
  assert.equal(noAir.verified, false);
  assert.equal(noAir.reason, 'requirements_failed');
  assert.ok(noAir.result.problem, 'findProblem deve apontar o sinal que parou');

  // 2. Porta que não existe no equipamento.
  const wrongPort = base();
  wrongPort.cables[0].to.port = 'in-nao-existe-1';
  const badPort = verifySubmission({ phase_id: phase.id }, wrongPort, 'normal');
  assert.equal(badPort.verified, false);
  assert.equal(badPort.reason, 'unknown_port');

  // 3. Equipamento que não está no catálogo oficial.
  const unknown = base();
  unknown.devices.push({ uid: 'fantasma#1', type: 'equipamento-inexistente' });
  const badDevice = verifySubmission({ phase_id: phase.id }, unknown, 'normal');
  assert.equal(badDevice.verified, false);
  assert.equal(badDevice.reason, 'unknown_device_type');

  // 4. UID duplicado.
  const duplicate = base();
  duplicate.devices.push({ uid: duplicate.devices[0].uid, type: 'pc' });
  const badUid = verifySubmission({ phase_id: phase.id }, duplicate, 'normal');
  assert.equal(badUid.verified, false);
  assert.equal(badUid.reason, 'duplicate_device_uid');

  // 5. Duas ligações na mesma porta.
  const reused = base();
  reused.cables.push({ ...reused.cables[0], id: 'duplicado' });
  const badReuse = verifySubmission({ phase_id: phase.id }, reused, 'normal');
  assert.equal(badReuse.verified, false);
  assert.equal(badReuse.reason, 'port_already_used');

  // 6. Saída ligada em saída (direção invertida).
  const reversed = base();
  const cable = reversed.cables.find((item) => item.type === 'sdi');
  [cable.from, cable.to] = [cable.to, cable.from];
  const badDirection = verifySubmission({ phase_id: phase.id }, reversed, 'normal');
  assert.equal(badDirection.verified, false);
  assert.equal(badDirection.reason, 'invalid_direction');

  // 7. Tipo declarado do cabo não bate com o tipo da porta.
  const wrongType = base();
  const sdiCable = wrongType.cables.find((item) => item.type === 'sdi');
  sdiCable.type = 'hdmi';
  const badType = verifySubmission({ phase_id: phase.id }, wrongType, 'normal');
  assert.equal(badType.verified, false);
  assert.equal(badType.reason, 'cable_type_mismatch');
});

test('fase inexistente não vira submissão verificada', () => {
  const verdict = verifySubmission({ phase_id: 'fase-que-nao-existe' }, { devices: [], cables: [] }, 'normal');
  assert.equal(verdict.verified, false);
  assert.equal(verdict.reason, 'phase_not_found');
});

test('controle (tally/DMX) não vira programa', () => {
  // O motor aceita a ligação de controle (saída → entrada do mesmo tipo), mas ela não
  // carrega sinal de programa e não chega à internet.
  const state = {
    devices: [
      { uid: 'tally', type: 'tally-controller' },
      { uid: 'lamp', type: 'tally-lamp' },
      { uid: 'dmx', type: 'controlador-dmx' },
      { uid: 'dimmer', type: 'dimmer-dmx' },
      { uid: 'net', type: 'local-internet' },
    ],
    cables: [
      {
        id: 'ctl-1',
        from: { uid: 'tally', port: 'out-tally-1' },
        to: { uid: 'lamp', port: 'in-tally-1' },
        type: 'tally',
      },
      {
        id: 'ctl-2',
        from: { uid: 'dmx', port: 'out-dmx-1' },
        to: { uid: 'dimmer', port: 'in-dmx-1' },
        type: 'dmx',
      },
    ],
  };

  const tally = engine.canConnect(
    engine.CATALOG,
    { devices: state.devices, cables: [] },
    { uid: 'tally', port: 'out-tally-1' },
    { uid: 'lamp', port: 'in-tally-1' },
  );
  assert.equal(tally.ok, true, 'tally é uma ligação válida de controle');

  const air = engine.onAir(engine.CATALOG, state);
  assert.equal(air.has('tally'), false, 'tally não coloca o controlador no ar');
  assert.equal(air.has('lamp'), false, 'tally não coloca a luz no ar');
  assert.equal(air.has('dmx'), false, 'DMX não coloca o controlador no ar');
  assert.equal(air.has('dimmer'), false, 'DMX não coloca o dimmer no ar');
  assert.deepEqual([...air], ['net'], 'só o ponto de internet (fixo) está no ar');

  const evaluation = engine.evaluate(engine.CATALOG, state, {
    requirements: [{ id: 'cam', label: 'Câmera no ar', check: { type: 'reach', role: 'camera', min: 1 } }],
  });
  assert.equal(evaluation.reqs[0].ok, false);

  // Na verificação oficial, uma bancada sem caminho de programa é rejeitada.
  const phase = engine.ALL_PHASES.find((item) => item.id === 'f1-forum');
  const verdict = verifySubmission({ phase_id: phase.id }, state, 'normal');
  assert.equal(verdict.verified, false);
});

test('o bundle gerado não contém segredo, URL real nem credencial', () => {
  const files = walk(sharedDir);
  const text = files.map((file) => readFileSync(file, 'utf8')).join('\n');

  assert.doesNotMatch(text, /eyJ[A-Za-z0-9_-]{10,}/, 'JWT encontrado no bundle');
  assert.doesNotMatch(text, /sk-[A-Za-z0-9]{20,}/, 'chave sk- encontrada no bundle');
  assert.doesNotMatch(
    text,
    /postgres(?:ql)?:\/\/[^\s'"]+:[^\s'"]+@/i,
    'URL de banco com credencial encontrada no bundle',
  );
  assert.doesNotMatch(
    text,
    /['"]https:\/\/[a-z0-9]{15,}\.supabase\.co['"]/i,
    'URL de projeto Supabase encontrada no bundle',
  );
  assert.doesNotMatch(
    text,
    /SUPABASE_(?:URL|ANON_KEY|SERVICE_ROLE_KEY)\s*[:=]\s*['"]https?:/i,
    'segredo Supabase hardcoded no bundle',
  );
  assert.doesNotMatch(
    text,
    /service[_-]?role[_-]?key\s*[:=]\s*['"][^'"]{10,}/i,
    'service role key hardcoded no bundle',
  );
});
