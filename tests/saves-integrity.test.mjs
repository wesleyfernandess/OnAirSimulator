// Integridade/migração de saves: casos positivos e adversariais controlados.
// Rode com: node --test tests/ (o módulo é puro: sem DOM, sem rede, sem localStorage).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  LANG_CODES, WARNINGS, SAVE_FORMAT, ENVELOPE_VERSION, INTEGRITY_LIMITS,
  validateSave, detectSaveVersion, migrateSaveIntegrity, exportSave, importSave,
  storageBudget, warningMessage, issueMessage, byteLength
} from '../src/data/saves-integrity.js';

const codes = (list) => list.map((x) => x.code);
const valid = (extra = {}) => ({ version: 3, xp: 0, money: 0, cards: 1, phases: {}, ...extra });

// Disponível só quando o PR #70 estiver presente; neste branch a injeção é exercitada com fakes.
let realValidator = null;
try { realValidator = (await import('../src/data/input-validation.js')).validateImportedJson; } catch {}
const has = (c) => (code) => codes(c || []).includes(code);

test('i18n: catálogo completo em pt/en/es, interpolação e fallback', () => {
  for (const [code, e] of Object.entries(WARNINGS)) {
    for (const c of LANG_CODES) assert.equal(typeof e[c], 'string', `${code} sem ${c}`);
    assert.ok(e.pt && e.en && e.es, `${code} incompleto`);
  }
  assert.equal(warningMessage('UNKNOWN_FIELD_PRESERVED', 'pt', { path: 'foo' }),
    'Campo desconhecido preservado em legacy: foo.');
  assert.match(warningMessage('FUTURE_VERSION', 'en', { version: 9, supported: 3 }), /newer/);
  assert.match(warningMessage('FUTURE_VERSION', 'es', { version: 9, supported: 3 }), /más nueva/);
  assert.equal(warningMessage('CODE_QUE_NAO_EXISTE'), WARNINGS.TYPE_INVALID.pt);
  const w = validateSave({ version: 9, xp: 0, money: 0, cards: 1, phases: {} }).warnings[0];
  assert.equal(issueMessage(w, 'en'), w.messages.en);
  assert.equal(issueMessage(w, 'pt'), w.message);
  assert.equal(byteLength('é'), 2);
  assert.equal(byteLength('😀'), 4);
});

test('save atual: válido, sem avisos, cópia nova e entrada intacta', () => {
  const raw = valid({ xp: 500, money: 120, cards: 2, stars: 6, level: 2, role: 'tecnico',
    phases: { f1: { bestStars: 3 } } });
  const r = validateSave(raw);
  assert.equal(r.ok, true);
  assert.deepEqual(r.warnings, []);
  assert.equal(r.version, 3);
  assert.notEqual(r.value, raw);
  assert.deepEqual(r.value.phases, raw.phases);
  assert.equal(raw.version, 3);
});

test('save antigo: detecta v1, reporta campos ausentes/inválidos e preserva o bruto', () => {
  const raw = { version: 1, xp: '500', phases: { f1: 2 }, experiencia: 120 };
  const r = validateSave(raw);
  assert.equal(r.ok, true);
  assert.equal(r.version, 1);
  assert.ok(has(r.warnings)('LEGACY_VERSION'));
  assert.ok(has(r.warnings)('INVALID_FIELD'));
  assert.ok(has(r.warnings)('MISSING_FIELD'));
  assert.ok(has(r.warnings)('UNKNOWN_FIELD_PRESERVED'));
  assert.equal(r.value.legacy.__invalid__.xp, '500');
  assert.equal(r.value.legacy.experiencia, 120);
  assert.equal('xp' in r.value, false);
  assert.equal(raw.xp, '500');
});

test('detecção de versão: declarada, heurística antiga e vazia', () => {
  assert.equal(detectSaveVersion({ version: 2 }), 2);
  assert.equal(detectSaveVersion({ xp: 5 }), 1);
  assert.equal(detectSaveVersion({ phases: { f1: 1 } }), 1);
  assert.equal(detectSaveVersion({}), 0);
  assert.equal(detectSaveVersion(null), 0);
});

test('campos desconhecidos ficam em legacy e a normalização é idempotente', () => {
  const raw = valid({ betaFlag: true, meta: { a: 1 } });
  const a = validateSave(raw);
  assert.equal(a.value.legacy.betaFlag, true);
  assert.deepEqual(a.value.legacy.meta, { a: 1 });
  assert.equal('betaFlag' in a.value, false);
  const b = validateSave(a.value);
  assert.deepEqual(b.value, a.value);
});

test('bucket unknown legado é mesclado em legacy, sem perda', () => {
  const r = validateSave(valid({ unknown: { old: 7 } }));
  assert.equal(r.value.legacy.__merged__.old, 7);
  assert.equal('unknown' in r.value, false);
  assert.ok(has(r.warnings)('LEGACY_MERGED'));
});

test('estrutura corrompida e tipo inesperado: aviso + valor bruto preservado', () => {
  const s = validateSave(valid({ phases: 'quebrado' }));
  assert.ok(has(s.warnings)('INVALID_FIELD'));
  assert.equal(s.value.legacy.__invalid__.phases, 'quebrado');
  assert.equal('phases' in s.value, false);

  const date = new Date('2020-01-01T00:00:00Z');
  const d = validateSave(valid({ when: date }));
  assert.ok(has(d.warnings)('CORRUPTED_STRUCTURE'));
  assert.equal(d.value.legacy.when, date);
});

test('migração interrompida: retoma do snapshot, preserva o marcador e é idempotente', () => {
  const raw = {
    version: 3, xp: 100, cards: 1,
    migration: { from: 2, to: 3, step: 1, completed: false,
      snapshot: { money: 55, stages: { a: 1 }, version: 3 } }
  };
  const r = validateSave(raw);
  assert.equal(r.ok, true);
  assert.equal(r.interrupted, true);
  assert.equal(r.recovered, true);
  assert.equal(r.value.money, 55);
  assert.deepEqual(r.value.stages, { a: 1 });
  assert.equal(r.value.legacy.__migration__.migration.step, 1);
  assert.equal('migration' in r.value, false);
  assert.ok(has(r.warnings)('INTERRUPTED_MIGRATION'));
  assert.ok(has(r.warnings)('MIGRATION_RECOVERED'));
  assert.equal(validateSave(r.value).interrupted, false);
});

test('migrador externo que apaga campo: dado restaurado em legacy com aviso', () => {
  const raw = { version: 1, xp: 10, money: 5, cards: 1, phases: {} };
  const r = migrateSaveIntegrity(raw, {
    migrate: (s) => { const { money, ...rest } = s; return { ...rest, version: 3 }; }
  });
  assert.equal(r.ok, true);
  assert.ok(has(r.warnings)('DATA_RESTORED'));
  assert.equal(r.value.legacy.__restored__.money, 5);
  assert.equal(r.originalVersion, 1);
});

test('migrador que lança ou devolve lixo: falha explícita, save preservado', () => {
  const raw = valid({ xp: 9 });
  const a = migrateSaveIntegrity(raw, { migrate: () => { throw new Error('boom'); } });
  assert.equal(a.ok, false);
  assert.ok(has(a.errors)('MIGRATION_FAILED'));
  assert.equal(a.value.xp, 9);
  const b = migrateSaveIntegrity(raw, { migrate: () => 42 });
  assert.equal(b.ok, false);
  assert.ok(has(b.errors)('MIGRATION_FAILED'));
});

test('export/import: envelope round-trip preserva progresso, avisos e campos extras', () => {
  const raw = valid({ xp: 10, money: 2, phases: { f1: { bestStars: 2 } }, perk: 'x' });
  const exp = exportSave(raw, { now: '2026-01-01T00:00:00.000Z' });
  assert.equal(exp.ok, true);
  const parsed = JSON.parse(exp.text);
  assert.equal(parsed.format, SAVE_FORMAT);
  assert.equal(parsed.envelopeVersion, ENVELOPE_VERSION);
  assert.equal(parsed.exportedAt, '2026-01-01T00:00:00.000Z');
  assert.equal(parsed.save.legacy.perk, 'x');

  const imp = importSave(exp.text);
  assert.equal(imp.ok, true);
  assert.equal(imp.value.xp, 10);
  assert.equal(imp.value.phases.f1.bestStars, 2);
  assert.equal(imp.value.legacy.perk, 'x');
  assert.ok(imp.envelope);
});

test('envelope de versão futura e envelope inválido', () => {
  const future = importSave(JSON.stringify({ format: SAVE_FORMAT, envelopeVersion: 99,
    extra: 'keep', save: valid() }));
  assert.equal(future.ok, true);
  assert.ok(has(future.warnings)('ENVELOPE_VERSION'));
  assert.equal(future.value.legacy.__envelope__.extra.extra, 'keep');

  const bad = importSave(JSON.stringify({ format: 'outro', save: valid() }));
  assert.equal(bad.ok, false);
  assert.ok(has(bad.errors)('ENVELOPE_INVALID'));

  // Campo de save chamado `save` não é envelope: é preservado como desconhecido.
  const bare = importSave(JSON.stringify(valid({ save: { inner: 1 } })));
  assert.equal(bare.ok, true);
  assert.deepEqual(bare.value.legacy.save, { inner: 1 });
});

test('JSON truncado e JSON malformado: recusa sem exceção', () => {
  const t = importSave('{"version":3,"xp":1');
  assert.equal(t.ok, false);
  assert.ok(has(t.errors)('TRUNCATED_JSON'));
  assert.equal(t.value, null);

  const m = importSave('{"version":,}');
  assert.equal(m.ok, false);
  assert.ok(has(m.errors)('MALFORMED_JSON'));
});

test('versão futura do save: aviso, sem rebaixar e sem perder campos novos', () => {
  const r = validateSave(valid({ version: 99, newField: 'future' }));
  assert.equal(r.ok, true);
  assert.equal(r.version, 99);
  assert.equal(r.value.version, 99);
  assert.equal(r.value.legacy.newField, 'future');
  assert.ok(has(r.warnings)('FUTURE_VERSION'));
});

test('proto pollution: __proto__ e cadeia constructor.prototype isolados, sem poluir nada', () => {
  const before = {}.polluted;
  // JSON cru: em literal JS, `__proto__:` alteraria o protótipo em vez de criar a chave.
  const r = importSave('{"version":3,"xp":1,"money":0,"cards":1,"phases":{},"__proto__":{"polluted":true}}');
  assert.equal(r.ok, true);
  assert.equal({}.polluted, before);
  assert.equal(Object.getPrototypeOf(r.value), Object.prototype);
  const d = Object.getOwnPropertyDescriptor(r.value.legacy.__dangerous__, '__proto__');
  assert.ok(d && d.value.polluted === true);
  assert.ok(has(r.warnings)('DANGEROUS_KEY_QUARANTINED'));

  const nested = importSave('{"version":3,"xp":0,"money":0,"cards":1,"phases":{},"meta":{"constructor":{"prototype":{"polluted":true}}}}');
  assert.equal({}.polluted, before);
  const bucket = nested.value.legacy.__dangerous__;
  assert.ok(Object.keys(bucket).some((k) => k.includes('constructor')));
  assert.ok(Object.keys(bucket).some((k) => k.includes('prototype')));
  assert.equal(Object.getPrototypeOf(nested.value), Object.prototype);
});

test('injeção do validador do #70: delega parsing e propaga falha/mensagens', () => {
  let calls = 0;
  const fake = (input, opts) => {
    calls++;
    assert.equal(typeof opts.allowedKeys, 'function');
    assert.equal(opts.allowedKeys('campoDesconhecido', ['campoDesconhecido']), true);
    return { ok: true, value: { version: 3, xp: 7, money: 0, cards: 1, phases: {}, custom: 1 } };
  };
  const ok = importSave('{"anything":1}', { validateImportedJson: fake });
  assert.equal(calls, 1);
  assert.equal(ok.ok, true);
  assert.equal(ok.value.xp, 7);
  assert.equal(ok.value.legacy.custom, 1);

  const reject = () => ({ ok: false, code: 'DANGEROUS_KEY',
    message: 'Chave perigosa bloqueada.', messages: { pt: 'Chave perigosa bloqueada.', en: 'Blocked.', es: 'Bloqueada.' } });
  const no = importSave('{"__proto__":{}}', { validateImportedJson: reject });
  assert.equal(no.ok, false);
  assert.equal(calls, 1); // não reprocessou: a validação é do validador injetado
  assert.ok(has(no.errors)('VALIDATOR_REJECTED'));
  assert.equal(no.errors[0].validatorMessages.en, 'Blocked.');

  const thrown = importSave('{}', { validateImportedJson: () => { throw new Error('x'); } });
  assert.equal(thrown.ok, false);
  assert.ok(has(thrown.errors)('VALIDATOR_REJECTED'));
});

test('integração real com #70, quando o módulo estiver disponível', { skip: !realValidator }, () => {
  const r = importSave('{"version":3,"xp":5,"money":1,"cards":1,"phases":{},"perk":"ok"}',
    { validateImportedJson: realValidator });
  assert.equal(r.ok, true);
  assert.equal(r.value.xp, 5);
  assert.equal(r.value.legacy.perk, 'ok');
  const poisoned = importSave('{"version":3,"__proto__":{"polluted":true}}',
    { validateImportedJson: realValidator });
  assert.equal(poisoned.ok, false);
  assert.equal({}.polluted, undefined);
});

test('limites de armazenamento: orçamento, quase cheio e excedido', () => {
  const roomy = storageBudget(valid(), { maxSaveBytes: INTEGRITY_LIMITS.maxSaveBytes });
  assert.equal(roomy.ok, true);
  assert.equal(roomy.level, 'ok');
  const near = storageBudget('a'.repeat(17), { maxSaveBytes: 20 });
  assert.equal(near.level, 'near');
  assert.ok(has(near.warnings)('STORAGE_NEAR_LIMIT'));
  const over = storageBudget('a'.repeat(40), { maxSaveBytes: 20 });
  assert.equal(over.ok, false);
  assert.equal(over.level, 'exceeded');
  assert.equal(over.remaining, 0);

  const big = validateSave(valid({ blob: 'x'.repeat(600) }), { maxSaveBytes: 512 });
  assert.equal(big.ok, false);
  assert.ok(has(big.errors)('STORAGE_EXCEEDED'));
  const exp = exportSave(valid({ blob: 'x'.repeat(2000) }),
    { maxSaveBytes: 100000, maxExportBytes: 1024 });
  assert.equal(exp.ok, false);
  assert.ok(has(exp.errors)('STORAGE_EXCEEDED'));
});

test('muitos campos desconhecidos: avisos agrupados, todos os dados preservados', () => {
  const raw = valid();
  for (let i = 0; i < 80; i++) raw['u' + i] = i;
  const r = validateSave(raw, { maxWarnings: 10, maxUnknownFields: 5 });
  assert.equal(r.ok, true);
  assert.ok(r.warnings.length <= 10);
  assert.ok(has(r.warnings)('WARNING_TRUNCATED'));
  for (let i = 0; i < 80; i++) assert.equal(r.value.legacy['u' + i], i);
  assert.equal(r.stats.unknown, 80);
});

test('aninhamento extremo: sem estouro de pilha, aviso e dado preservado', () => {
  let deep = { v: 1 };
  for (let i = 0; i < 300; i++) deep = { v: deep };
  const r = validateSave(valid({ deep }));
  assert.equal(r.ok, true);
  assert.ok(has(r.warnings)('DEPTH_EXCEEDED'));
  assert.ok(r.value.legacy.deep);
});

test('entradas não-objeto e não-JSON são recusadas sem exceção', () => {
  for (const bad of [42, null, [], undefined, true]) {
    const r = validateSave(bad);
    assert.equal(r.ok, false);
    assert.ok(has(r.errors)('TYPE_INVALID'));
  }
  const r = validateSave('texto solto');
  assert.equal(r.ok, false);
  assert.ok(has(r.errors)('MALFORMED_JSON'));
});
