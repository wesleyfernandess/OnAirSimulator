import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import {
  ONLINE_GUARD_CONTRACT, SUBMISSION_SCHEMA, SERVER_AUTHORITY_FIELDS,
  LANG_CODES, ERROR_MESSAGES, errorMessage,
  resolveRuntimeMode, createSubmissionEnvelope, validateAuthority,
  createRankingKey, parseRankingKey, classifyResult, preserveLocalSave,
  describeContract, createOnlineGuard
} from '../src/data/online-guard.js';

const ID = '11111111-1111-4111-8111-111111111111';
const otherId = '22222222-2222-4222-8222-222222222222';

function input(overrides = {}) {
  return {
    phaseId: 'f1-forum',
    gameVersionId: 'v0.6.0',
    mode: 'campaign',
    difficulty: 'normal',
    state: {
      devices: [{ uid: 'cam-1', type: 'camera' }],
      cables: [{
        from: { uid: 'cam-1', port: 'hdmi-out' },
        to: { uid: 'mix-1', port: 'hdmi-in' },
        type: 'hdmi'
      }]
    },
    ...overrides
  };
}

function competitive(overrides = {}) {
  return input({ scope: 'competitive', seasonId: 's1', clientSubmissionId: ID, ...overrides });
}

// Validador mínimo com o mesmo contrato de validateImportedJson (#70).
function stubValidator(calls) {
  return (value, options) => {
    calls.push(options);
    if (value && value.evil === true) return { ok: false, code: 'KEY_NOT_ALLOWED', message: 'no' };
    if (value && value.throw === true) throw new Error('validator boom');
    return { ok: true, value: JSON.parse(JSON.stringify(value)) };
  };
}

// Se o PR #70 estiver presente (branch empilhada), usamos o validador real.
let realValidator = null;
try {
  ({ validateImportedJson: realValidator } = await import('../src/data/input-validation.js'));
} catch {
  realValidator = null;
}

/* --------------------------- offline-first --------------------------- */

test('offline-first: o módulo é puro, sem rede, DOM ou configuração obrigatória', () => {
  const src = readFileSync(new URL('../src/data/online-guard.js', import.meta.url), 'utf8');
  assert.doesNotMatch(src, /\bfetch\s*\(/);
  assert.doesNotMatch(src, /new\s+XMLHttpRequest/);
  assert.doesNotMatch(src, /\bdocument\./);
  assert.doesNotMatch(src, /\bwindow\./);
  assert.doesNotMatch(src, /\bfrom\s+['"]/);
  assert.equal(describeContract().requiresOnline, false);
  assert.equal(describeContract().contract, ONLINE_GUARD_CONTRACT);
  assert.deepEqual(describeContract().trainingModes, ['sandbox', 'academy', 'sos']);
});

test('offline sem config: ausência de config é estado normal, não erro', () => {
  for (const cfg of [undefined, null]) {
    const r = resolveRuntimeMode(cfg);
    assert.equal(r.ok, true);
    assert.equal(r.value.mode, 'offline');
    assert.equal(r.value.requiresOnline, false);
  }
});

test('config incompleta ou de exemplo cai para offline sem erro', () => {
  for (const cfg of [{}, { url: 'https://<ref>.supabase.co', publicKey: '<publica>' },
    { url: 'https://proj.supabase.co', publicKey: '' },
    { url: 'ftp://proj.supabase.co', publicKey: 'sb_publishable_exemplo' }]) {
    const r = resolveRuntimeMode(cfg);
    assert.equal(r.ok, true, JSON.stringify(cfg));
    assert.equal(r.value.mode, 'offline');
  }
});

test('config pública válida ativa online; chave administrativa é recusada', () => {
  const ok = resolveRuntimeMode({ url: 'https://proj.supabase.co', publicKey: 'sb_publishable_exemplo' });
  assert.equal(ok.ok, true);
  assert.equal(ok.value.mode, 'online');
  for (const key of ['service_role_x', 'sb_secret_x', 'sbp_token_x']) {
    const r = resolveRuntimeMode({ url: 'https://proj.supabase.co', publicKey: key });
    assert.equal(r.ok, false);
    assert.equal(r.code, 'SECRET_LIKE_KEY');
  }
});

test('runtime local também aceita localhost para desenvolvimento', () => {
  const r = resolveRuntimeMode({ url: 'http://127.0.0.1:54321', publicKey: 'anon-local' });
  assert.equal(r.ok, true);
  assert.equal(r.value.mode, 'online');
});

/* ------------------- envelope e autoridade ------------------- */

test('submissão sem scope é local e não competitiva', () => {
  const r = createSubmissionEnvelope(input());
  assert.equal(r.ok, true, JSON.stringify(r));
  assert.equal(r.value.scope, 'local');
  assert.equal(r.value.contract, ONLINE_GUARD_CONTRACT);
  assert.equal(r.value.schema, SUBMISSION_SCHEMA);
  assert.equal(r.value.rankingKey, null);
  assert.equal(r.value.seasonId, null);
  assert.equal(r.value.clientSubmissionId, null);
  for (const field of SERVER_AUTHORITY_FIELDS) assert.equal(Object.hasOwn(r.value, field), false);
});

test('submissão local de treino é aceita sem contexto de ranking', () => {
  const r = createSubmissionEnvelope(input({ mode: 'sandbox', scope: 'local' }));
  assert.equal(r.ok, true);
  assert.equal(r.value.mode, 'sandbox');
  assert.equal(r.value.rankingKey, null);
});

test('escopo local descarta season/id mesmo quando o chamador os envia', () => {
  const r = createSubmissionEnvelope(input({ scope: 'local', seasonId: 's1', clientSubmissionId: ID }));
  assert.equal(r.ok, true);
  assert.equal(r.value.seasonId, null);
  assert.equal(r.value.clientSubmissionId, null);
  assert.equal(r.value.rankingKey, null);
});

test('submissão competitiva exige scope explícito, modo de campanha e idempotência', () => {
  const r = createSubmissionEnvelope(competitive());
  assert.equal(r.ok, true, JSON.stringify(r));
  assert.equal(r.value.scope, 'competitive');
  assert.equal(r.value.seasonId, 's1');
  assert.equal(r.value.clientSubmissionId, ID);
  assert.equal(r.value.rankingKey, 's1|f1-forum|campaign|normal|v0.6.0');
});

test('campos de autoridade do servidor são rejeitados no cliente', () => {
  for (const field of ['stars', 'xp', 'money', 'level', 'score', 'cost', 'profit',
    'budget', 'ranking', 'position', 'result', 'status', 'user_id', 'email', 'token']) {
    const r = createSubmissionEnvelope(input({ [field]: 999 }));
    assert.equal(r.ok, false, field);
    assert.equal(r.code, 'UNTRUSTED_FIELD', field);
    assert.equal(r.detail.field, field);
  }
});

test('campo de autoridade aninhado na bancada também é rejeitado', () => {
  const state = input().state;
  state.devices[0].xp = 99999;
  const r = createSubmissionEnvelope(input({ state }));
  assert.equal(r.ok, false);
  assert.equal(r.code, 'UNTRUSTED_FIELD');
  assert.equal(r.detail.field, 'state.devices.0.xp');
});

test('envelope íntegro passa pela validação de autoridade', () => {
  const envelope = createSubmissionEnvelope(competitive()).value;
  const r = validateAuthority(envelope);
  assert.equal(r.ok, true, JSON.stringify(r));
  assert.equal(r.value.authority, 'server');
  assert.equal(r.value.envelope.rankingKey, envelope.rankingKey);
  assert.ok(r.value.serverComputes.includes('stars'));
  assert.ok(r.value.serverComputes.includes('xp'));
  assert.ok(r.value.clientMaySend.includes('state'));
  assert.equal(r.value.clientMaySend.includes('stars'), false);
});

test('envelope local íntegro passa pela validação de autoridade', () => {
  const r = validateAuthority(createSubmissionEnvelope(input()).value);
  assert.equal(r.ok, true, JSON.stringify(r));
  assert.equal(r.value.envelope.scope, 'local');
  assert.equal(r.value.envelope.rankingKey, null);
});

test('envelope alterado após criação é rejeitado', () => {
  const envelope = createSubmissionEnvelope(competitive()).value;
  const tampered = { ...envelope, difficulty: 'profissional' };
  const r = validateAuthority(tampered);
  assert.equal(r.ok, false);
  assert.equal(r.code, 'ENVELOPE_TAMPERED');
});

test('envelope com resultado injetado é recusado pela autoridade', () => {
  const envelope = createSubmissionEnvelope(input()).value;
  const r = validateAuthority({ ...envelope, result: { stars: 3 } });
  assert.equal(r.ok, false);
  assert.equal(r.code, 'UNTRUSTED_FIELD');
});

test('contrato de submissão incompatível é recusado', () => {
  const envelope = createSubmissionEnvelope(input()).value;
  assert.equal(validateAuthority({ ...envelope, contract: 'onair.outro/1' }).code, 'CONTRACT_MISMATCH');
  assert.equal(validateAuthority({ ...envelope, schema: 'submission/2' }).code, 'CONTRACT_MISMATCH');
});

/* ------------------- injeção opcional do #70 ------------------- */

test('validador injetado é chamado com whitelist e limites', () => {
  const calls = [];
  const r = createSubmissionEnvelope(input({ scope: 'local' }), { validateImportedJson: stubValidator(calls) });
  assert.equal(r.ok, true, JSON.stringify(r));
  assert.equal(calls.length, 1);
  assert.ok(calls[0].allowedKeys.includes('state.*'));
  assert.equal(calls[0].maxDepth, 12);
  assert.equal(calls[0].lang, 'pt');
});

test('recusa do validador injetado é mapeada sem confiar na mensagem dele', () => {
  const calls = [];
  const r = createSubmissionEnvelope(input({ evil: true }), { validateImportedJson: stubValidator(calls) });
  assert.equal(r.ok, false);
  assert.equal(r.code, 'VALIDATOR_REJECTED');
  assert.equal(r.detail.sourceCode, 'KEY_NOT_ALLOWED');
  assert.equal(r.message, errorMessage('VALIDATOR_REJECTED', 'pt'));
});

test('validador injetado que lança exceção falha fechado', () => {
  const calls = [];
  const r = createSubmissionEnvelope(input({ throw: true }), { validateImportedJson: stubValidator(calls) });
  assert.equal(r.ok, false);
  assert.equal(r.code, 'VALIDATOR_REJECTED');
  assert.equal(r.detail.sourceCode, 'THREW');
});

if (realValidator) {
  test('validador real do #70 pode ser injetado sem quebrar o envelope', () => {
    const r = createSubmissionEnvelope(competitive(), { validateImportedJson: realValidator });
    assert.equal(r.ok, true, JSON.stringify(r));
    assert.equal(r.value.rankingKey, 's1|f1-forum|campaign|normal|v0.6.0');
    const check = validateAuthority(r.value, { validateImportedJson: realValidator });
    assert.equal(check.ok, true, JSON.stringify(check));
  });
}

test('fábrica createOnlineGuard mantém o validador e o idioma injetados', () => {
  const guard = createOnlineGuard({ lang: 'en', validateImportedJson: stubValidator([]) });
  const r = guard.createSubmissionEnvelope(input());
  assert.equal(r.ok, true);
  assert.equal(guard.errorMessage('UNTRUSTED_FIELD'), 'Server-controlled field rejected on the client.');
  assert.equal(guard.describeContract().authority, 'server');
});

/* ------------------- ranking competitivo ------------------- */

test('chaves de ranking separam temporada, fase, modo, dificuldade e versão', () => {
  const base = { seasonId: 's1', phaseId: 'f1-forum', mode: 'campaign', difficulty: 'normal', gameVersionId: 'v0.6.0' };
  const key = createRankingKey(base);
  assert.equal(key.ok, true);
  assert.equal(key.value, 's1|f1-forum|campaign|normal|v0.6.0');
  const variants = [
    { ...base, seasonId: 's2' },
    { ...base, phaseId: 'f2-podcast' },
    { ...base, difficulty: 'profissional' },
    { ...base, gameVersionId: 'v0.7.0' },
    { ...base, mode: 'sandbox' }
  ];
  const keys = variants.map((v) => createRankingKey(v));
  assert.equal(new Set([key.value, ...keys.filter((k) => k.ok).map((k) => k.value)]).size, 5);
  assert.equal(keys[4].code, 'NON_COMPETITIVE_MODE');
});

test('modos de treino nunca geram chave de ranking', () => {
  for (const mode of ['sandbox', 'academy', 'sos']) {
    const r = createRankingKey({ phaseId: 'f1-forum', gameVersionId: 'v0.6.0', mode });
    assert.equal(r.ok, false, mode);
    assert.equal(r.code, 'NON_COMPETITIVE_MODE');
  }
  const c = classifyResult({ mode: 'academy', scope: 'competitive', phaseId: 'f1-forum', gameVersionId: 'v0.6.0' });
  assert.equal(c.ok, false);
  assert.equal(c.code, 'NON_COMPETITIVE_MODE');
});

test('chave de ranking faz round-trip e rejeita valor malformado', () => {
  const p = parseRankingKey('s1|f1-forum|campaign|normal|v0.6.0');
  assert.equal(p.ok, true);
  assert.deepEqual(p.value, {
    seasonId: 's1', phaseId: 'f1-forum', mode: 'campaign', difficulty: 'normal', gameVersionId: 'v0.6.0'
  });
  for (const bad of ['', 's1|f1', 's1|f1|campaign|normal|v0.6.0|x', null, 42]) {
    assert.equal(parseRankingKey(bad).ok, false, String(bad));
  }
});

test('classificação separa resultado local de competitivo', () => {
  const local = classifyResult({ mode: 'campaign' });
  assert.equal(local.ok, true);
  assert.equal(local.value.scope, 'local');
  assert.equal(local.value.competitive, false);
  assert.equal(local.value.rankingKey, null);
  assert.equal(local.value.requiresOnline, false);

  const comp = classifyResult({
    scope: 'competitive', mode: 'campaign', seasonId: 's1',
    phaseId: 'f1-forum', difficulty: 'normal', gameVersionId: 'v0.6.0'
  });
  assert.equal(comp.ok, true);
  assert.equal(comp.value.competitive, true);
  assert.equal(comp.value.authority, 'server');
  assert.equal(comp.value.rankingKey, 's1|f1-forum|campaign|normal|v0.6.0');
});

/* ------------------- saves antigos ------------------- */

test('save antigo é preservado integralmente sem exigir online', () => {
  const save = {
    version: 1, xp: 1250, money: 430, cards: 2,
    phases: { 'f1-forum': { stars: 3, best: 120 }, 'f2-podcast': { stars: 2 } },
    seen: ['a1', 'a2'], difficulty: 'normal', lang: 'pt-BR',
    order: [1, 2, 3]
  };
  const snapshot = JSON.parse(JSON.stringify(save));
  const r = preserveLocalSave(save);
  assert.equal(r.ok, true, JSON.stringify(r));
  assert.deepEqual(r.value.save, snapshot);
  assert.deepEqual(save, snapshot);
  assert.notEqual(r.value.save, save);
  assert.equal(r.value.requiresOnline, false);
  assert.equal(r.value.rankingKey, null);
});

test('save antigo também é preservado com o validador do #70', () => {
  const validator = realValidator || stubValidator([]);
  const save = { version: 1, xp: 50, money: 10, cards: 1, phases: { 'f1-forum': { stars: 1 } }, seen: [] };
  const r = preserveLocalSave(save, { validateImportedJson: validator });
  assert.equal(r.ok, true, JSON.stringify(r));
  assert.deepEqual(r.value.save, save);
});

test('save malformado é recusado sem apagar o original', () => {
  const circular = {};
  circular.self = circular;
  for (const bad of [null, undefined, [], 'xp=1', 42, circular]) {
    const r = preserveLocalSave(bad);
    assert.equal(r.ok, false, String(bad));
  }
});

test('chave perigosa em save é bloqueada', () => {
  const save = JSON.parse('{"version":1,"__proto__":{"polluted":true}}');
  const r = preserveLocalSave(save);
  assert.equal(r.ok, false);
  assert.equal(r.code, 'DANGEROUS_KEY');
});

/* ------------------- dados malformados ------------------- */

test('entradas malformadas são recusadas sem lançar exceção', () => {
  for (const bad of [null, undefined, [], 'state', 7, true]) {
    const r = createSubmissionEnvelope(bad);
    assert.equal(r.ok, false, String(bad));
    assert.equal(r.code, 'MALFORMED_INPUT');
  }
});

test('campos de contexto inválidos são recusados um a um', () => {
  const cases = [
    [{ phaseId: 'F1!' }, 'INVALID_PHASE'],
    [{ gameVersionId: 'v0.6' }, 'INVALID_VERSION'],
    [{ mode: 'ranked' }, 'INVALID_MODE'],
    [{ difficulty: 'impossivel' }, 'INVALID_DIFFICULTY'],
    [{ scope: 'ranked' }, 'SCOPE_MISMATCH']
  ];
  for (const [override, code] of cases) {
    const r = createSubmissionEnvelope(input(override));
    assert.equal(r.ok, false, JSON.stringify(override));
    assert.equal(r.code, code);
  }
});

test('submissão competitiva com temporada ou id inválidos é recusada', () => {
  assert.equal(createSubmissionEnvelope(competitive({ seasonId: 'T1!' })).code, 'INVALID_SEASON');
  assert.equal(createSubmissionEnvelope(competitive({ clientSubmissionId: 'abc' })).code, 'INVALID_SUBMISSION_ID');
  assert.equal(createSubmissionEnvelope(input({ scope: 'competitive', seasonId: 's1' })).code, 'INVALID_SUBMISSION_ID');
});

test('bancada malformada é recusada', () => {
  const states = [
    null,
    { devices: [], cables: {} },
    { devices: [{ uid: '', type: 'camera' }], cables: [] },
    { devices: [], cables: [{ from: { uid: 'a', port: 'p' }, to: { uid: 'b' }, type: 'hdmi' }] },
    { devices: [], cables: [{ from: { uid: 'a', port: 'p' }, to: { uid: 'b', port: 'q' }, type: '' }] },
    { devices: Array.from({ length: 201 }, () => ({ uid: 'a', type: 'camera' })), cables: [] }
  ];
  for (const state of states) {
    const r = createSubmissionEnvelope(input({ state }));
    assert.equal(r.ok, false, JSON.stringify(state).slice(0, 80));
    assert.ok(['INVALID_STATE', 'TOO_LARGE'].includes(r.code), r.code);
  }
});

test('objeto circular na submissão é recusado sem travar', () => {
  const state = input().state;
  state.extra = {};
  state.extra.self = state.extra;
  const r = createSubmissionEnvelope(input({ state }));
  assert.equal(r.ok, false);
});

/* ------------------- mensagens pt/en/es ------------------- */

test('todo código de erro tem mensagem em pt, en e es', () => {
  for (const [code, msgs] of Object.entries(ERROR_MESSAGES)) {
    for (const lang of LANG_CODES) {
      assert.equal(typeof msgs[lang], 'string', `${code}.${lang}`);
      assert.ok(msgs[lang].length > 0, `${code}.${lang}`);
    }
    assert.equal(errorMessage(code, 'pt'), msgs.pt);
    assert.equal(errorMessage(code, 'xx'), msgs.pt);
  }
  assert.notEqual(errorMessage('UNTRUSTED_FIELD', 'pt'), errorMessage('UNTRUSTED_FIELD', 'en'));
  assert.notEqual(errorMessage('UNTRUSTED_FIELD', 'en'), errorMessage('UNTRUSTED_FIELD', 'es'));
});

test('resultados de falha carregam as três traduções', () => {
  const r = createSubmissionEnvelope(input({ stars: 3 }));
  assert.equal(r.ok, false);
  assert.deepEqual(Object.keys(r.messages).sort(), ['en', 'es', 'pt']);
});
