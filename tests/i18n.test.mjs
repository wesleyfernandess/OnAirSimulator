// Idiomas da interface (docs/contratos/i18n.md). Rode com: node --test tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { STRINGS } from '../src/i18n/strings.js';
import { LANGS, BASE_LANG, FALLBACK_LANG, t, tn, tx, num, chain } from '../src/i18n/i18n.js';

const ROOT = new URL('../', import.meta.url);
const read = (p) => readFileSync(new URL(p, ROOT), 'utf8');
const UI_JS = readdirSync(new URL('src/ui/', ROOT)).filter((f) => f.endsWith('.js')).map((f) => `src/ui/${f}`);
const HTML = ['index.html', 'simulador-corte/index.html'];
const FILES = [...UI_JS, ...HTML];
const KEYS = Object.keys(STRINGS);
const CODES = LANGS.map((l) => l.code);
const REQUIRED = [...new Set([BASE_LANG, FALLBACK_LANG])]; // completos sempre; os outros idiomas só informam
const varsOf = (s) => [...String(s).matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(',');

test('LANGS: códigos únicos, nome e htmlLang; pt e en presentes', () => {
  assert.equal(new Set(CODES).size, CODES.length);
  for (const l of LANGS) { assert.ok(l.name && l.htmlLang, `idioma ${l.code} sem name/htmlLang`); }
  for (const c of REQUIRED) assert.ok(CODES.includes(c), `falta ${c} em LANGS`);
});

test('toda chave tem pt e só usa idiomas de LANGS', () => {
  for (const k of KEYS) {
    assert.ok(typeof STRINGS[k][BASE_LANG] === 'string' && STRINGS[k][BASE_LANG], `chave sem ${BASE_LANG}: ${k}`);
    for (const c of Object.keys(STRINGS[k])) assert.ok(CODES.includes(c), `chave ${k} tem idioma fora de LANGS: ${c}`);
  }
});

test('faltantes por idioma (pt e en obrigatórios completos; os outros só informam)', () => {
  const report = {};
  for (const c of CODES) report[c] = KEYS.filter((k) => !STRINGS[k][c]);
  console.log('i18n: ' + KEYS.length + ' chaves; faltam ' + CODES.map((c) => `${c}=${report[c].length}`).join(' '));
  for (const c of CODES) if (report[c].length && !REQUIRED.includes(c)) console.log(`  ${c} sem tradução (cai em ${chain(c).slice(1).join(' → ')}): ${report[c].slice(0, 15).join(', ')}${report[c].length > 15 ? '…' : ''}`);
  for (const c of REQUIRED) assert.deepEqual(report[c], [], `faltam traduções obrigatórias em ${c}`);
});

test('interpolação: as mesmas variáveis em todos os idiomas', () => {
  for (const k of KEYS) {
    const base = varsOf(STRINGS[k][BASE_LANG]);
    for (const c of CODES) if (STRINGS[k][c]) assert.equal(varsOf(STRINGS[k][c]), base, `variáveis diferentes em ${k} (${c})`);
  }
});

test('plural: chave.one e chave.other andam juntas', () => {
  for (const k of KEYS) {
    const m = k.match(/^(.*)\.(one|other)$/);
    if (m) assert.ok(STRINGS[`${m[1]}.${m[2] === 'one' ? 'other' : 'one'}`], `plural incompleto: ${k}`);
  }
});

test('nunca "régie" em nenhuma língua', () => {
  for (const k of KEYS) for (const c of CODES) assert.ok(!/r[ée]gie/i.test(STRINGS[k][c] || ''), `"régie" em ${k} (${c})`);
});

// Chaves usadas no código: qualquer literal 'prefixo.algo' com um prefixo conhecido (pega t('x'), tn('x'),
// ternários e data-i18n). Famílias montadas em tempo de execução são conferidas à parte.
const PREFIXES = [...new Set(KEYS.map((k) => k.split('.')[0]))];
const KEY_RE = new RegExp(`(['"\`])((?:${PREFIXES.join('|')})\\.[A-Za-z0-9.]*[A-Za-z0-9])\\1`, 'g');
const DYNAMIC = [
  ...['hide', 'show'].flatMap((a) => ['cat', 'side'].map((p) => `pane.${a}.${p}`)),   // t(`pane.${...}.${k}`)
  ...['stand', 'fadeUp', 'ftb', 'prep', 'cut', 'mix', 'gcOn', 'gcOff', 'fault', 'back'].map((k) => `sim.dir.${k}`), // say_(k)
  ...[1, 2, 3, 4, 5].flatMap((n) => [`sim.say.${n}`, `sim.cam.${n}`])
];
test('chaves usadas no código existem', () => {
  const used = new Map();
  for (const f of FILES) {
    const src = read(f);
    for (const m of src.matchAll(KEY_RE)) used.set(m[2], f);
    for (const m of src.matchAll(/data-i18n="([^"]+)"/g)) used.set(m[1], f);
    for (const m of src.matchAll(/data-i18n-attr="([^"]+)"/g)) for (const pair of m[1].split(';')) used.set(pair.split(':')[1].trim(), f);
    for (const m of src.matchAll(/\btn\(\s*['"]([\w.]+)['"]/g)) { used.set(`${m[1]}.one`, f); used.set(`${m[1]}.other`, f); used.delete(m[1]); }
  }
  for (const k of DYNAMIC) used.set(k, '(dinâmica)');
  const missing = [...used].filter(([k]) => !STRINGS[k] && !(STRINGS[`${k}.one`] && STRINGS[`${k}.other`]));
  assert.deepEqual(missing.map(([k, f]) => `${f}: ${k}`), []);
  assert.ok(used.size > 150, `poucas chaves encontradas no código (${used.size}): o varredor quebrou?`);
});

test('avisos do motor: o molde pt de cada eng.* existe em src/engine/graph.js', () => {
  const g = read('src/engine/graph.js');
  for (const k of KEYS.filter((x) => x.startsWith('eng.'))) {
    for (const part of STRINGS[k].pt.split(/\{\w+\}/).map((s) => s.trim()).filter((s) => s.length > 2)) {
      assert.ok(g.includes(part), `${k}: "${part}" não está mais no motor (atualize o molde em strings.js)`);
    }
  }
});

test('t, tn, tx, fallback e números', () => {
  assert.equal(t('cat.items.other', { n: 3 }, 'pt'), '3 itens');
  assert.equal(tn('cat.items', 1, null, 'en'), '1 item');
  assert.equal(t('chave.que.nao.existe'), 'chave.que.nao.existe');
  // Idioma sem tradução cai no en e depois no pt; pt só usa pt.
  assert.deepEqual(chain('it'), ['it', FALLBACK_LANG, BASE_LANG]);
  assert.deepEqual(chain(BASE_LANG), [BASE_LANG]);
  assert.equal(tx({ pt: 'Câmera', en: 'Camera' }, 'it'), 'Camera');
  assert.equal(tx({ pt: 'Câmera' }, 'it'), 'Câmera');
  assert.equal(tx('só pt', 'en'), 'só pt');
  assert.equal(num(4000, 0, 'pt'), '4.000');
  assert.equal(num(4000, 0, 'en'), '4,000');
  if (CODES.includes('es')) assert.equal(num(4000, 0, 'es'), '4.000');
  assert.equal(num(1.5, 2, 'pt'), '1,50');
});

/* ---------- auditoria: texto visível em português fora do i18n ---------- */
// Varre literais de string/template dos .js da UI e dos <script> das páginas, nós de texto e atributos visíveis
// (aria-label, title, placeholder, alt) do HTML. Comentários, CSS e o <head> (título e metas iniciais para busca e
// compartilhamento; o JS troca o título pelo idioma) ficam de fora.
const PT_ACCENT = /[À-ÖØ-öø-ÿ]/;          // letras acentuadas (sem × e ÷)
const PT_WORDS = /(^|[^\p{L}])(para|com|não|você|uma|seu|sua|mais|sem|ainda|aqui|cabo|cabos|fase|fases|bancada|carta|cartas|verba|custo|lucro|erro|erros|nível|até|ligue|toque|equipe|equipamentos?|itens|diretor|corte|teste|tela|porta|ajuda|carreira|dificuldade|relatório|recomeçar|buscar|fechar|copiar|voltar|jogar)(?![\p{L}])/iu;
// Allowlist curta: [arquivo, trecho, por quê].
const ALLOW = [
  ['simulador-corte/index.html', 'PRAÇA PÚBLICA', 'nome próprio do programa fictício desenhado nas cenas'],
  ['src/ui/app.js', 'regie-montagem-v1', 'chave antiga de localStorage (migração), não aparece na tela']
];
const allowed = (f, s) => ALLOW.some(([af, frag]) => af === f && s.includes(frag));
const looksPt = (s) => {
  const v = s.replace(/\s+/g, ' ').trim();
  if (!v) return false;
  if (PT_ACCENT.test(v)) return true;
  return /\s/.test(v) && PT_WORDS.test(v);
};

// Lexer mínimo de JS: devolve os literais (string e partes fixas de template) com a linha. Pula comentários e regex.
function jsLiterals(src, line0 = 1) {
  const out = [];
  let i = 0, line = line0, prev = '';
  const nl = (s) => { for (const c of s) if (c === '\n') line++; };
  const regexOk = () => !prev || /[(,=:[!&|?{};+\-*%<>~^]$/.test(prev) || /\b(return|typeof|case|in|of)$/.test(prev);
  function readTemplate() { // i aponta para depois do `
    const parts = []; let buf = '', start = line;
    while (i < src.length) {
      const c = src[i];
      if (c === '\\') { buf += src.slice(i, i + 2); nl(src.slice(i, i + 2)); i += 2; continue; }
      if (c === '`') { i++; break; }
      if (c === '$' && src[i + 1] === '{') { parts.push(buf); buf = ''; i += 2; code(true); continue; }
      if (c === '\n') line++;
      buf += c; i++;
    }
    parts.push(buf);
    out.push({ line: start, text: parts.join('\u0000'), tpl: true });
  }
  function code(inExpr) {
    let depth = 0;
    while (i < src.length) {
      const c = src[i];
      if (c === '\n') { line++; i++; continue; }
      if (/\s/.test(c)) { i++; continue; }
      if (c === '/' && src[i + 1] === '/') { while (i < src.length && src[i] !== '\n') i++; continue; }
      if (c === '/' && src[i + 1] === '*') { const e = src.indexOf('*/', i + 2); nl(src.slice(i, e)); i = e + 2; continue; }
      if (c === '"' || c === "'") {
        let j = i + 1, s = '';
        while (j < src.length && src[j] !== c) { if (src[j] === '\\') { s += src[j + 1]; j += 2; } else s += src[j++]; }
        out.push({ line, text: s }); i = j + 1; prev = 'x'; continue;
      }
      if (c === '`') { i++; readTemplate(); prev = 'x'; continue; }
      if (c === '/' && regexOk()) {
        let j = i + 1, cls = false;
        while (j < src.length && (cls || src[j] !== '/')) { if (src[j] === '\\') j++; else if (src[j] === '[') cls = true; else if (src[j] === ']') cls = false; j++; }
        i = j + 1; while (/[a-z]/.test(src[i] || '')) i++; prev = 'x'; continue;
      }
      if (inExpr) { if (c === '{') depth++; else if (c === '}') { if (depth === 0) { i++; return; } depth--; } }
      const w = src.slice(i).match(/^[A-Za-z_$][\w$]*/);
      if (w) { prev = w[0]; i += w[0].length; continue; }
      prev = c; i++;
    }
  }
  code(false);
  return out;
}
const lineAt = (src, idx) => src.slice(0, idx).split('\n').length;
const VISIBLE_ATTR = /\b(aria-label|title|placeholder|alt)="([^"]*)"/g;

function auditJs(file, src, line0) {
  const hits = [];
  for (const lit of jsLiterals(src, line0)) {
    const raw = lit.text;
    // Atributos visíveis dentro de HTML montado em string/template.
    for (const m of raw.matchAll(VISIBLE_ATTR)) if (looksPt(m[2].replace(/\u0000/g, ' '))) hits.push([lit.line, m[2]]);
    const text = raw.replace(/<[^>]*>/g, ' ').replace(/\u0000/g, ' ');
    // Identificadores, chaves e caminhos (sem espaço e sem acento) não são texto visível.
    if (!/\s/.test(text.trim()) && !PT_ACCENT.test(text)) continue;
    if (looksPt(text)) hits.push([lit.line, text.trim().slice(0, 90)]);
  }
  return hits.filter(([, s]) => !allowed(file, s)).map(([l, s]) => `${file}:${l}  ${s}`);
}
function auditHtml(file, src) {
  const hits = [];
  // <script>: como JS (com a linha de onde começa).
  for (const m of src.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)) {
    const body = m[1], at = m.index + m[0].indexOf(body);
    hits.push(...auditJs(file, body, lineAt(src, at)));
  }
  // Fora do <head>, sem script, style e comentários: mantém o tamanho para as linhas baterem.
  const blank = (s) => s.replace(/[^\n]/g, ' ');
  let body = src.replace(/<head>[\s\S]*?<\/head>/, blank)
    .replace(/<(script|style)\b[\s\S]*?<\/\1>/g, blank).replace(/<!--[\s\S]*?-->/g, blank);
  for (const m of body.matchAll(VISIBLE_ATTR)) if (looksPt(m[2])) hits.push(`${file}:${lineAt(src, m.index)}  ${m[1]}="${m[2]}"`);
  for (const m of body.matchAll(/>([^<]+)</g)) if (looksPt(m[1])) hits.push(`${file}:${lineAt(src, m.index)}  ${m[1].trim().slice(0, 90)}`);
  return hits.filter((h) => !ALLOW.some(([af, frag]) => af === file && h.includes(frag)));
}

test('auditoria: nenhum texto visível em português fora do i18n (UI e simulador)', () => {
  const hits = [];
  for (const f of UI_JS) hits.push(...auditJs(f, read(f), 1));
  for (const f of HTML) hits.push(...auditHtml(f, read(f)));
  assert.deepEqual(hits, [], 'texto em português fora de src/i18n/strings.js:\n' + hits.join('\n'));
});

test('auditoria: o varredor acha texto português plantado (teste do teste)', () => {
  const js = "const a = 1; // comentário com você\nel.innerHTML = `<button aria-label=\"Fechar janela\">${x}</button><p>Ligue o cabo na porta</p>`;\nconst b = /[\"']/g; toast('Bancada zerada.');";
  const hits = auditJs('x.js', js, 1);
  assert.equal(hits.length, 3, hits.join('\n'));
  assert.deepEqual(auditJs('x.js', "const k = 'onair-bancada-'; t('bench.added');", 1), []);
  const html = '<head><title>Título</title></head><body><button title="Abrir fases">x</button><p>Teste da tela</p><style>.a{content:"não"}</style></body>';
  assert.equal(auditHtml('x.html', html).length, 2);
});

/* ---------- avisos do motor traduzidos pelos moldes eng.* ---------- */
test('avisos do motor: en/es traduzem tudo o que o motor gera (canConnect, missing, findProblem, detalhe)', async () => {
  const { fromBase } = await import('../src/i18n/i18n.js');
  const { CATALOG, EQUIPMENT } = await import('../src/data/equipment.js');
  const { BRIEFINGS } = await import('../src/data/briefings.js');
  const { REFERENCES } = await import('../src/data/solutions.js');
  const { canConnect, missing, computeActive, findProblem, evaluate } = await import('../src/engine/graph.js');
  const { PORTS } = await import('../src/data/ports.js');
  const portLabels = Object.values(PORTS).map((p) => p.label); // rótulos de porta são dados (Etapa 2)
  const msgs = new Map(); // mensagem → partes de dados que podem ficar em pt (rótulos de requisito, nomes)
  const add = (m, data = []) => { if (m) msgs.set(m, data); };
  // canConnect: toda combinação de tipos de porta entre dois equipamentos, nos dois sentidos.
  const sample = new Map();
  for (const e of EQUIPMENT) for (const p of e.ports) if (!sample.has(`${p.type}|${p.dir}`)) sample.set(`${p.type}|${p.dir}`, [e.id, p.id]);
  const list = [...sample.values()];
  for (const [ta, pa] of list) for (const [tb, pb] of list) {
    const s = { devices: [{ uid: 'a', type: ta }, { uid: 'b', type: tb }], cables: [] };
    add(canConnect(CATALOG, s, { uid: 'a', port: pa }, { uid: 'b', port: pb }).msg);
  }
  add(canConnect(CATALOG, { devices: [{ uid: 'a', type: list[0][0] }], cables: [] }, { uid: 'a', port: list[0][1] }, { uid: 'a', port: list[0][1] }).msg);
  // missing: cada equipamento sozinho.
  for (const e of EQUIPMENT) { const s = { devices: [{ uid: 'x', type: e.id }], cables: [] }; for (const m of missing(CATALOG, s, 'x', computeActive(CATALOG, s))) add(m); }
  // findProblem e detalhe: bancada vazia e referência sem cada um dos cabos, em todas as fases.
  for (const b of BRIEFINGS) {
    const ref = REFERENCES[b.id]?.(); if (!ref) continue;
    const states = [{ devices: [], cables: [] }, ...ref.cables.map((c) => ({ ...ref, cables: ref.cables.filter((k) => k !== c) }))];
    for (const s of states) {
      const labels = b.requirements?.map((r) => r.label).filter(Boolean) ?? [];
      const names = s.devices.map((d) => CATALOG[d.type]?.name).filter(Boolean);
      const p = findProblem(CATALOG, s, b); if (p && p.kind !== 'budget') add(p.msg, [...labels, ...names]);
      for (const r of evaluate(CATALOG, s, b).reqs) if (r.detail && !/^[\d/]+$/.test(r.detail)) add(r.detail);
    }
  }
  assert.ok(msgs.size > 20, `poucas mensagens geradas (${msgs.size})`);
  // Palavras que denunciam pt sobrando (no es, só as que não existem em espanhol).
  const PT_ALL = /(^|[^\p{L}])(não|liga|encaixa|falta|sinal|chega|equipamento|desligado|tela|porta|saída|entrada|ocupada|bancada|adicione|monte|conversor|fone)(?![\p{L}])/iu;
  const PT_ES = /(^|[^\p{L}])(não|liga|encaixa|sinal|chega|equipamento|desligado|tela|porta|saída|ocupada|bancada|adicione|monte|fone)(?![\p{L}])/iu;
  const bad = [];
  for (const code of CODES.filter((c) => c !== BASE_LANG)) for (const [m, data] of msgs) {
    let out = fromBase(m, 'eng.', code);
    for (const d of [...data, ...portLabels].sort((a, b) => b.length - a.length)) out = out.split(d).join(' ');
    if (out === m || (code === 'es' ? PT_ES : PT_ALL).test(out)) bad.push(`${code}: ${m} => ${fromBase(m, 'eng.', code)}`);
  }
  assert.deepEqual(bad, []);
});

/* ---------- dados embutidos nos avisos do motor (nomes, portas, cabos, rótulos de requisito) ---------- */
// O motor escreve em pt com pedaços de dados também em pt; a UI (src/ui/engmsg.js) troca o molde e cada pedaço.
// Para cada aviso gerado pelos cenários (canConnect entre todos os tipos, missing, findProblem e detalhe com a
// referência de cada fase sem um cabo), a versão en/es não pode conter o pt de nenhum dado cuja tradução difere.
test('avisos do motor: en/es sem nome de equipamento, porta, cabo ou rótulo de requisito em pt', async () => {
  const { engText, dataText } = await import('../src/ui/engmsg.js');
  const { CATALOG, EQUIPMENT } = await import('../src/data/equipment.js');
  const { BRIEFINGS, DIFFICULTIES } = await import('../src/data/briefings.js');
  const { REFERENCES } = await import('../src/data/solutions.js');
  const { PORTS } = await import('../src/data/ports.js');
  const { canConnect, missing, computeActive, findProblem, evaluate } = await import('../src/engine/graph.js');
  // Dados que o motor pode embutir.
  const data = [...BRIEFINGS.flatMap((b) => b.requirements.map((r) => r.label)), ...EQUIPMENT.flatMap((e) => [e.name, ...e.ports.map((p) => p.label)]),
    ...Object.values(PORTS).flatMap((p) => [p.label, p.cable]), ...DIFFICULTIES.map((d) => d.name)].filter((v) => v && typeof v === 'object');
  const msgs = new Map(); // mensagem → fase (contexto dos rótulos)
  const add = (m, b = null) => { if (m && !msgs.has(m)) msgs.set(m, b); };
  const sample = new Map();
  for (const e of EQUIPMENT) for (const p of e.ports) if (!sample.has(`${p.type}|${p.dir}`)) sample.set(`${p.type}|${p.dir}`, [e.id, p.id]);
  for (const [ta, pa] of sample.values()) for (const [tb, pb] of sample.values()) {
    add(canConnect(CATALOG, { devices: [{ uid: 'a', type: ta }, { uid: 'b', type: tb }], cables: [] }, { uid: 'a', port: pa }, { uid: 'b', port: pb }).msg);
  }
  for (const e of EQUIPMENT) { const s = { devices: [{ uid: 'x', type: e.id }], cables: [] }; for (const m of missing(CATALOG, s, 'x', computeActive(CATALOG, s))) add(m); }
  let withData = 0;
  for (const b of BRIEFINGS) {
    const ref = REFERENCES[b.id]?.(); if (!ref) continue;
    const states = [{ devices: [], cables: [] }, ...ref.cables.map((c) => ({ ...ref, cables: ref.cables.filter((k) => k !== c) })),
      ...ref.devices.filter((d) => !CATALOG[d.type].fixed).map((d) => ({ devices: ref.devices.filter((x) => x !== d), cables: ref.cables.filter((c) => c.from.uid !== d.uid && c.to.uid !== d.uid) }))];
    for (const s of states) {
      const p = findProblem(CATALOG, s, b); if (p && p.kind !== 'budget') add(p.msg, b);
      for (const r of evaluate(CATALOG, s, b).reqs) if (r.detail && !/^[\d/]+$/.test(r.detail)) add(r.detail, b);
    }
  }
  const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const bad = [];
  for (const [m, b] of msgs) {
    if (data.some((v) => m.includes(v.pt))) withData++;
    for (const code of CODES.filter((c) => c !== BASE_LANG)) {
      const out = engText(m, code, b);
      for (const v of data) {
        const tr = tx(v, code);
        if (tr === v.pt || tr.includes(v.pt)) continue;
        if (new RegExp(`(^|[^\\p{L}])${esc(v.pt)}(?![\\p{L}])`, 'u').test(out)) bad.push(`${code}: "${v.pt}" em: ${out}`);
      }
      // O rótulo do requisito na frente vira o rótulo traduzido da fase (carta de ajuda e checklist).
      const r = b?.requirements.find((q) => m.startsWith(`${q.label.pt}:`));
      if (r) assert.ok(out.startsWith(`${tx(r.label, code)}:`), `${code}: rótulo não traduzido: ${out}`);
    }
  }
  assert.ok(withData > 20, `poucos avisos com dados embutidos (${withData})`);
  assert.deepEqual([...new Set(bad)], []);
  // Save antigo do histórico de erros (nome e porta gravados como string pt) e objeto novo.
  const cam = EQUIPMENT.find((e) => e.name.en !== e.name.pt);
  assert.equal(dataText(cam.name.pt, 'en'), cam.name.en);
  assert.equal(dataText(cam.name, 'es'), cam.name.es);
  assert.equal(dataText('desconhecido', 'en'), 'desconhecido');
});
