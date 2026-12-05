// Integridade do catálogo, dos roles e das fases. Roda junto com npm test.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { CATALOG, CATEGORIES, EQUIPMENT } from '../src/data/equipment.js';
import { ROLES } from '../src/data/roles.js';
import { BRIEFINGS, INTRO, OPERATOR, UPCOMING, CHAPTERS, TUTORIAL, ALL_PHASES, recommendedDifficulty } from '../src/data/briefings.js';
import { REFERENCES, ALTERNATIVES } from '../src/data/solutions.js';
import { PORTS } from '../src/data/ports.js';
import { DEPARTMENTS, departmentById, categoryById } from '../src/data/taxonomy.js';
import { bill, evaluate, stars, findProblem, canConnect, computeActive, fedFromMics, missing, onAir } from '../src/engine/graph.js';

const iconIndex = JSON.parse(readFileSync(fileURLToPath(new URL('../assets/icons/index.json', import.meta.url)), 'utf8'));
const iconPaths = new Set(Object.entries(iconIndex).flatMap(([cat, names]) => names.map((name) => `${cat}/${name}`)));
const CHECK_TYPES = new Set(['reach', 'count', 'perRole', 'fed', 'via', 'shows', 'through', 'monitor', 'budget', 'allActive']);
const OLD_PHASES = ['f1-forum', 'f2-podcast', 'f3-culto', 'f4-culto-completo'];

// Montagem de referência ou alternativa: equipamentos e cabos precisam existir de verdade no catálogo.
const assertMount = (state, tag) => {
  const byUid = new Map(state.devices.map((d) => [d.uid, d]));
  for (const d of state.devices) assert.ok(CATALOG[d.type], `${tag}: equipamento inexistente (${d.type})`);
  for (const c of state.cables) {
    const from = byUid.get(c.from.uid), to = byUid.get(c.to.uid);
    assert.ok(from && to, `${tag}/${c.id}: cabo aponta para equipamento inexistente`);
    const pf = CATALOG[from.type].ports.find((p) => p.id === c.from.port);
    const pt = CATALOG[to.type].ports.find((p) => p.id === c.to.port);
    assert.ok(pf, `${tag}/${c.id}: porta de origem inexistente`);
    assert.ok(pt, `${tag}/${c.id}: porta de destino inexistente`);
    assert.equal(pf.dir, 'out', `${tag}/${c.id}: origem não é saída`);
    assert.equal(pt.dir, 'in', `${tag}/${c.id}: destino não é entrada`);
    assert.equal(pf.type, pt.type, `${tag}/${c.id}: tipos diferentes`);
    assert.equal(c.type, pf.type, `${tag}/${c.id}: tipo do cabo não bate com a porta`);
  }
};

test('catálogo: ids únicos e categorias válidas', () => {
  const ids = new Set();
  for (const e of EQUIPMENT) {
    assert.ok(!ids.has(e.id), `id repetido: ${e.id}`);
    ids.add(e.id);
    assert.ok(CATEGORIES.includes(e.cat) || e.cat === 'Local', `${e.id}: categoria inválida (${e.cat})`);
  }
});

test('catálogo: contrato mínimo de cada equipamento', () => {
  for (const e of EQUIPMENT) {
    assert.match(e.id, /^[a-z0-9]+(?:-[a-z0-9]+)*$/, `${e.id}: id fora do kebab-case`);
    assert.ok(e.name && e.name.trim(), `${e.id}: sem nome`);
    assert.ok(e.desc && e.desc.trim(), `${e.id}: sem descrição didática`);
    assert.ok(Number.isFinite(e.price) && e.price >= 0, `${e.id}: preço inválido`);
    assert.ok(Array.isArray(e.roles), `${e.id}: roles precisa ser array`);
    assert.ok(Array.isArray(e.ports), `${e.id}: ports precisa ser array`);
    assert.equal(new Set(e.roles).size, e.roles.length, `${e.id}: role repetido`);
  }
});

test('catálogo: portas existentes, direções válidas e ids únicos por equipamento', () => {
  for (const e of EQUIPMENT) {
    const ids = new Set();
    for (const p of e.ports) {
      assert.ok(PORTS[p.type], `${e.id}: tipo de porta inexistente (${p.type})`);
      assert.ok(['in', 'out'].includes(p.dir), `${e.id}/${p.id}: direção inválida`);
      assert.ok(!ids.has(p.id), `${e.id}: porta repetida (${p.id})`);
      ids.add(p.id);
      if (p.req) assert.equal(p.dir, 'in', `${e.id}/${p.id}: só entrada pode ser obrigatória`);
      if (p.req) assert.ok(['ac', 'pilha', 'lente'].includes(p.type), `${e.id}/${p.id}: requisito utilitário inesperado`);
    }
  }
});

test('catálogo: todo role usado está documentado em roles.js', () => {
  for (const e of EQUIPMENT) {
    for (const r of e.roles) {
      assert.ok(ROLES[r], `${e.id}: role não documentado (${r})`);
    }
  }
});

test('catálogo: ícones declarados existem no índice e no disco', () => {
  for (const e of EQUIPMENT) {
    if (!e.img) continue;
    assert.ok(iconPaths.has(e.img), `${e.id}: img fora do index.json (${e.img})`);
    const file = fileURLToPath(new URL(`../assets/icons/${e.img}.webp`, import.meta.url));
    assert.doesNotThrow(() => readFileSync(file), `${e.id}: arquivo de ícone ausente (${e.img}.webp)`);
  }
});

test('catálogo: equipamentos fixos existem e são usados apenas como venue', () => {
  const fixed = new Set(EQUIPMENT.filter((e) => e.fixed).map((e) => e.id));
  for (const id of ['local-tomada', 'local-internet']) assert.ok(fixed.has(id), `fixo ausente: ${id}`);
  for (const b of BRIEFINGS) {
    for (const id of b.venue || ['local-tomada', 'local-internet']) {
      assert.ok(CATALOG[id], `${b.id}: venue inexistente (${id})`);
      assert.ok(fixed.has(id), `${b.id}: venue não é fixo (${id})`);
    }
  }
});

test('catálogo: taxonomia hierárquica válida em todos os itens', () => {
  assert.equal(new Set(DEPARTMENTS.map((d) => d.id)).size, DEPARTMENTS.length, 'departamento repetido');
  for (const d of DEPARTMENTS) {
    assert.equal(new Set(d.categories.map((c) => c.id)).size, d.categories.length, `${d.id}: categoria repetida`);
  }
  const usados = new Set();
  for (const e of EQUIPMENT) {
    const d = departmentById(e.department);
    assert.ok(d, `${e.id}: departamento inválido (${e.department})`);
    const c = categoryById(e.department, e.category);
    assert.ok(c, `${e.id}: categoria inválida (${e.department}/${e.category})`);
    assert.ok(c.subcategories.includes(e.subcategory), `${e.id}: subcategoria inválida (${e.subcategory})`);
    assert.ok(['equipment', 'professional', 'support', 'consumable', 'fixed'].includes(e.kind), `${e.id}: kind inválido`);
    assert.ok(['Básico', 'Intermediário', 'Profissional', 'Avançado', 'Broadcast', 'Infraestrutura'].includes(e.tier), `${e.id}: tier inválido`);
    assert.ok(Array.isArray(e.tags) && e.tags.length > 0, `${e.id}: sem tags`);
    usados.add(e.department);
    if (e.kind === 'professional') assert.ok(e.roles.length > 0, `${e.id}: profissional sem role`);
  }
  assert.ok(usados.size >= 9, `taxonomia precisa cobrir ao menos 9 departamentos (tem ${usados.size})`);
  assert.equal(EQUIPMENT.filter((e) => e.kind === 'professional').length, 17, 'profissionais precisam ficar separados');
});

test('catálogo: variantes anunciam capacidade real de portas', () => {
  const count = (id, dir, type) => CATALOG[id].ports.filter((p) => p.dir === dir && p.type === type).length;
  assert.equal(count('switcher-sdi-16', 'in', 'sdi'), 16);
  assert.equal(count('cap-hdmi-8', 'in', 'hdmi'), 8);
  assert.equal(count('dist-hdmi-8', 'out', 'hdmi'), 8);
  assert.equal(count('mesa-digital-48', 'in', 'xlr'), 48);
  assert.equal(count('switch-rede-16', 'in', 'rj45'), 16);
  assert.equal(count('switcher-sdi-16', 'out', 'sdi'), 2);
  assert.equal(count('nobreak', 'out', 'ac'), 4);
  assert.equal(count('dist-sdi-8', 'out', 'sdi'), 8);
  assert.equal(count('cap-sdi-8', 'in', 'sdi'), 8);
  assert.equal(count('switch-rede-24', 'in', 'rj45'), 24);
  assert.equal(count('gerador', 'out', 'ac'), 4);
});

test('catálogo: lote de variantes funcionais chega a 150 selecionáveis, com taxonomia e portas únicas', () => {
  const novos = [
    'switcher-hdmi-12', 'switcher-sdi-24', 'cap-hdmi-2', 'cap-sdi-2', 'dist-hdmi-2', 'dist-sdi-16',
    'monitor-4k', 'monitor-estudio', 'gravador-2ch', 'servidor-replay-4', 'gerador-caracteres-2', 'servidor-playback-4',
    'mesa-digital-12', 'mesa-digital-24', 'mesa-digital-64', 'interface-2', 'interface-16', 'stagebox-16',
    'splitter-mic-3', 'di-passivo', 'amp-palco', 'caixa-ativa-12', 'sistema-in-ear-2',
    'switch-rede-48', 'decoder-hdmi', 'decoder-sdi', 'modem-bonding',
    'regua-8', 'nobreak-2kva', 'gerador-8', 'tripe-pesado', 'rack-24u', 'truss-3m',
  ];
  assert.deepEqual(novos.filter((id) => !CATALOG[id]), []);
  assert.ok(EQUIPMENT.filter((e) => !e.fixed).length >= 150, 'catálogo selecionável abaixo de 150 itens');

  const count = (id, dir, type) => CATALOG[id].ports.filter((p) => p.dir === dir && p.type === type).length;
  // Vídeo: mais entradas/saídas de verdade, não só nome novo.
  assert.equal(count('switcher-hdmi-12', 'in', 'hdmi'), 12);
  assert.equal(count('switcher-hdmi-12', 'out', 'hdmi'), 2);
  assert.equal(count('switcher-sdi-24', 'in', 'sdi'), 24);
  assert.equal(count('switcher-sdi-24', 'out', 'sdi'), 4);
  assert.equal(count('cap-hdmi-2', 'in', 'hdmi'), 2);
  assert.equal(count('cap-sdi-2', 'in', 'sdi'), 2);
  assert.equal(count('dist-hdmi-2', 'out', 'hdmi'), 2);
  assert.equal(count('dist-sdi-16', 'out', 'sdi'), 16);
  assert.equal(count('monitor-4k', 'in', 'hdmi'), 2);
  assert.equal(count('monitor-4k', 'in', 'sdi'), 1);
  assert.equal(count('monitor-estudio', 'in', 'sdi'), 2);
  assert.equal(count('gravador-2ch', 'in', 'sdi'), 2);
  assert.equal(count('gravador-2ch', 'in', 'hdmi'), 1);
  assert.equal(count('servidor-replay-4', 'in', 'sdi'), 4);
  assert.equal(count('servidor-replay-4', 'out', 'sdi'), 2);
  assert.equal(count('gerador-caracteres-2', 'out', 'hdmi'), 2);
  assert.equal(count('gerador-caracteres-2', 'out', 'sdi'), 1);
  assert.equal(count('servidor-playback-4', 'out', 'hdmi'), 4);
  // Áudio: canais e retornos maiores.
  assert.equal(count('mesa-digital-12', 'in', 'xlr'), 12);
  assert.equal(count('mesa-digital-12', 'out', 'xlr'), 2);
  assert.equal(count('mesa-digital-24', 'in', 'xlr'), 24);
  assert.equal(count('mesa-digital-24', 'out', 'xlr'), 4);
  assert.equal(count('mesa-digital-64', 'in', 'xlr'), 64);
  assert.equal(count('mesa-digital-64', 'out', 'xlr'), 8);
  assert.equal(count('interface-2', 'in', 'xlr'), 2);
  assert.equal(count('interface-16', 'in', 'xlr'), 16);
  assert.equal(count('stagebox-16', 'in', 'xlr'), 16);
  assert.equal(count('stagebox-16', 'out', 'xlr'), 4);
  assert.equal(count('splitter-mic-3', 'out', 'xlr'), 3);
  assert.equal(count('di-passivo', 'in', 'xlr'), 2);
  assert.equal(count('di-passivo', 'out', 'xlr'), 2);
  assert.equal(count('amp-palco', 'out', 'xlr'), 2);
  assert.equal(count('caixa-ativa-12', 'out', 'xlr'), 1);
  assert.equal(count('sistema-in-ear-2', 'out', 'rf'), 2);
  // Rede, energia e estrutura.
  assert.equal(count('switch-rede-48', 'in', 'rj45'), 48);
  assert.equal(count('switch-rede-48', 'out', 'rj45'), 4);
  assert.equal(count('decoder-hdmi', 'out', 'hdmi'), 1);
  assert.equal(count('decoder-sdi', 'out', 'sdi'), 1);
  assert.equal(count('modem-bonding', 'in', 'rj45'), 2);
  assert.equal(count('regua-8', 'out', 'ac'), 8);
  assert.equal(count('nobreak-2kva', 'out', 'ac'), 6);
  assert.equal(count('gerador-8', 'out', 'ac'), 8);

  // Os itens novos pertencem a famílias coerentes e não entram na aba Equipe.
  assert.equal(CATALOG['decoder-hdmi'].department, 'rede');
  assert.equal(CATALOG['decoder-hdmi'].category, 'encoders');
  assert.equal(CATALOG['modem-bonding'].category, 'redundancia');
  assert.equal(CATALOG['modem-bonding'].subcategory, 'Bonding');
  assert.equal(CATALOG['di-passivo'].subcategory, 'DI');
  assert.equal(CATALOG['splitter-mic-3'].subcategory, 'Splitter');
  assert.equal(CATALOG['stagebox-16'].subcategory, 'Stagebox');
  assert.equal(CATALOG['amp-palco'].subcategory, 'Amplificador');
  assert.equal(CATALOG['caixa-ativa-12'].subcategory, 'Caixa ativa');
  assert.equal(CATALOG['monitor-4k'].category, 'monitoracao');
  assert.equal(CATALOG['tripe-pesado'].kind, 'support');
  assert.equal(CATALOG['rack-24u'].department, 'estrutura');
  assert.equal(CATALOG['truss-3m'].category, 'truss');
  assert.equal(CATALOG['regua-8'].capacity, '8 tomadas');
  assert.equal(CATALOG['nobreak-2kva'].capacity, '6 tomadas');
  assert.equal(CATALOG['gerador-8'].capacity, '8 tomadas');
  for (const id of novos) assert.notEqual(CATALOG[id].kind, 'professional', `${id}: variante não é profissional`);

  // Nenhum item novo repete a assinatura de portas de outro equipamento (itens sem sinal, como suportes, ficam fora).
  const sig = (e) => e.ports.map((p) => `${p.dir}:${p.type}:${p.req ? 'req' : ''}`).sort().join('|');
  for (const id of novos) {
    const signal = CATALOG[id].ports.filter((p) => !['ac', 'pilha', 'lente'].includes(p.type));
    if (!signal.length) continue;
    const iguais = EQUIPMENT.filter((e) => e.id !== id && sig(e) === sig(CATALOG[id])).map((e) => e.id);
    assert.deepEqual(iguais, [], `${id}: portas idênticas a ${iguais.join(', ')}`);
  }
});

test('catálogo: base expandida sem perder os equipamentos antigos', () => {
  for (const id of ['cam-fixa', 'cam-mirrorless', 'switcher', 'pc', 'mic-sf', 'mesa-som', 'regua', 'operador']) {
    assert.ok(CATALOG[id], `equipamento antigo ausente: ${id}`);
  }
  assert.ok(EQUIPMENT.filter((e) => !e.fixed).length >= 82, 'catálogo selecionável abaixo da meta do lote');
});

test('catálogo: lote P1-001 adiciona distribuição e captura sem substituir função antiga', () => {
  const novos = ['dist-audio', 'gravador-audio', 'da-sdi', 'monitor-campo', 'captura-sdi-usb'];
  assert.deepEqual(novos.filter((id) => !CATALOG[id]), []);
  assert.ok(CATALOG['gravador-audio'].roles.includes('audio-recorder'), 'gravador de áudio precisa de role própria');
  assert.ok(!CATALOG['gravador-audio'].roles.includes('recorder'), 'audio-recorder não pode inflar o gravador de vídeo');
  for (const id of ['dist-audio', 'da-sdi', 'monitor-campo', 'captura-sdi-usb']) {
    assert.ok(!CATALOG[id].roles.includes('recorder'), `${id}: não pode disputar o role recorder`);
  }
  // Nenhum item novo repete a assinatura de portas de um equipamento existente.
  const sig = (e) => e.ports.map((p) => `${p.dir}:${p.type}:${p.req ? 'req' : ''}`).sort().join('|');
  for (const id of novos) {
    const iguais = EQUIPMENT.filter((e) => e.id !== id && sig(e) === sig(CATALOG[id])).map((e) => e.id);
    assert.deepEqual(iguais, [], `${id}: portas idênticas a ${iguais.join(', ')}`);
  }
});

test('fases: ids únicos, progressão de nível e conteúdo obrigatório', () => {
  const ids = new Set();
  for (const b of ALL_PHASES) {
    assert.ok(!ids.has(b.id), `fase repetida: ${b.id}`);
    ids.add(b.id);
    assert.ok(b.title && b.client && b.summary, `${b.id}: título/cliente/resumo ausente`);
    assert.ok(CHAPTERS.includes(b.chapter), `${b.id}: capítulo inválido (${b.chapter})`);
    assert.ok(Array.isArray(b.rundown) && b.rundown.length >= 4, `${b.id}: roteiro curto`);
    assert.ok(Array.isArray(b.notes) && b.notes.length >= 3, `${b.id}: notas de local insuficientes`);
    assert.ok(Number.isInteger(b.minLevel) && b.minLevel >= 1, `${b.id}: minLevel inválido`);
  }
  let lastLevel = 0;
  for (const b of BRIEFINGS) {
    assert.ok(b.minLevel >= lastLevel, `${b.id}: progressão de nível regrediu`);
    lastLevel = b.minLevel;
  }
  assert.equal(ALL_PHASES[0].id, 'f0-tutorial', 'o primeiro contato precisa ser o assistente');
  assert.equal(BRIEFINGS[0].minLevel, 1, 'a primeira fase precisa liberar no nível 1');
  for (const id of OLD_PHASES) assert.ok(ids.has(id), `fase antiga ausente (save quebraria): ${id}`);
  assert.ok(BRIEFINGS.length >= 10, 'campanha abaixo da meta do lote');
});

test('dificuldade: treinamento no início e subida gradual na campanha', () => {
  for (const b of INTRO) assert.equal(recommendedDifficulty(b), 'treinamento');
  assert.equal(recommendedDifficulty(BRIEFINGS.find((b) => b.id === 'f1-forum')), 'facil');
  assert.equal(recommendedDifficulty(BRIEFINGS.find((b) => b.id === 'f7-webinar')), 'normal');
  assert.equal(recommendedDifficulty(BRIEFINGS.find((b) => b.id === 'f17-volei')), 'profissional');
});

test('capítulos: ordem única, todos usados e toda fase classificada', () => {
  assert.ok(CHAPTERS.length >= 5, 'campanha precisa de pelo menos cinco capítulos');
  assert.equal(new Set(CHAPTERS).size, CHAPTERS.length, 'capítulo repetido');
  for (const ch of CHAPTERS) {
    assert.ok(ALL_PHASES.some((b) => b.chapter === ch), `capítulo vazio: ${ch}`);
  }
  for (const b of ALL_PHASES) assert.ok(CHAPTERS.includes(b.chapter), `${b.id}: capítulo fora da lista`);
});

test('fases: requisitos válidos, com dica e ids únicos', () => {
  const rolesComEquipamento = new Set(EQUIPMENT.flatMap((e) => e.roles));
  for (const b of ALL_PHASES) {
    const ids = new Set();
    assert.ok(Array.isArray(b.requirements) && b.requirements.length > 0, `${b.id}: sem requisitos`);
    for (const r of b.requirements) {
      assert.ok(r.id && !ids.has(r.id), `${b.id}: requisito repetido (${r.id})`);
      ids.add(r.id);
      assert.ok(r.label && r.label.trim(), `${b.id}/${r.id}: sem label`);
      assert.ok(r.hint && r.hint.trim(), `${b.id}/${r.id}: sem dica`);
      assert.ok(CHECK_TYPES.has(r.check?.type), `${b.id}/${r.id}: check inválido (${r.check?.type})`);
      if (['reach', 'count', 'perRole', 'fed', 'via', 'shows', 'through'].includes(r.check.type)) {
        assert.ok(r.check.role, `${b.id}/${r.id}: check ${r.check.type} sem role`);
      }
      if (r.check.type === 'perRole') assert.ok(r.check.per, `${b.id}/${r.id}: perRole sem per`);
      if (r.check.type === 'via') assert.ok(PORTS[r.check.cable], `${b.id}/${r.id}: cabo inválido`);
      if (r.check.type === 'through') assert.ok(r.check.via, `${b.id}/${r.id}: through sem via`);
      if (r.check.type === 'shows') assert.ok(r.check.source, `${b.id}/${r.id}: shows sem source`);
      for (const role of [r.check.role, r.check.per, r.check.via, r.check.source].filter(Boolean)) {
        assert.ok(rolesComEquipamento.has(role), `${b.id}/${r.id}: nenhum equipamento tem o role ${role}`);
      }
    }
  }
});

test('fases: toda referência existe, usa equipamentos/portas reais e passa em tudo', () => {
  for (const b of ALL_PHASES) {
    const ref = REFERENCES[b.id];
    assert.equal(typeof ref, 'function', `${b.id}: sem solução de referência`);
    const state = ref();
    assert.ok(state.devices.length > 0, `${b.id}: referência vazia`);
    assertMount(state, b.id);
    const ev = evaluate(CATALOG, state, b);
    for (const r of ev.reqs) assert.ok(r.ok, `${b.id}: falhou ${r.label} (${r.detail})`);
    const custo = bill(CATALOG, state).total;
    if (b.budget != null) assert.ok(custo <= b.budget, `${b.id}: referência custa ${custo}, acima da verba ${b.budget}`);
    assert.equal(stars(CATALOG, state, b, { refCost: custo, mistakes: 0 }).stars, 3, `${b.id}: referência não tira 3 estrelas`);
    assert.equal(findProblem(CATALOG, state, b), null, `${b.id}: findProblem aponta erro na referência`);
  }
});

test('carreira inicial: oito etapas simples, encadeadas e sem internet antes da hora', () => {
  assert.equal(INTRO.length, 8, 'o primeiro capítulo precisa de oito etapas');
  assert.equal(TUTORIAL.id, 'f0-tutorial');
  assert.equal(TUTORIAL.intro, true);
  assert.equal(TUTORIAL.chapter, 'Assistente de montagem');
  assert.equal(TUTORIAL.requires.length, 0);
  assert.equal(TUTORIAL.budget, null, 'a primeira etapa não deve começar com verba');
  assert.ok(TUTORIAL.coach.length >= 3, 'tutorial precisa de passo a passo');
  assert.ok(!TUTORIAL.requirements.some((r) => r.check.type === 'budget'), 'a primeira etapa não deve ter requisito de verba');
  assert.ok(!TUTORIAL.requirements.some((r) => ['reach', 'through'].includes(r.check.type)), 'A1 não deve exigir internet');
  for (let i = 1; i < INTRO.length; i++) {
    assert.deepEqual(INTRO[i].requires, [INTRO[i - 1].id], `${INTRO[i].id}: precisa encadear na etapa anterior`);
    assert.equal(INTRO[i].chapter, 'Assistente de montagem', `${INTRO[i].id}: capítulo errado`);
  }
  for (const b of INTRO) {
    for (const [tag, fn] of [['ref', REFERENCES[b.id]], ['alt', ALTERNATIVES[b.id]]]) {
      assert.equal(typeof fn, 'function', `${b.id} sem ${tag}`);
      const state = fn();
      assertMount(state, `intro-${tag}`);
      const ev = evaluate(CATALOG, state, b);
      for (const r of ev.reqs) assert.ok(r.ok, `${b.id}/${tag}: falhou ${r.label}`);
      const cost = bill(CATALOG, state).total;
      if (b.budget != null) assert.ok(cost <= b.budget, `${b.id}/${tag}: custo ${cost} acima da verba`);
      assert.equal(stars(CATALOG, state, b, { refCost: cost, mistakes: 0 }).stars, 3);
      assert.equal(findProblem(CATALOG, state, b), null);
    }
  }
  const forum = BRIEFINGS.find((b) => b.id === 'f1-forum');
  assert.deepEqual(forum.requires, ['b2-reuniao'], 'o fórum precisa esperar as duas produções de operador');
});

test('operador de montagem: duas produções-ponte, uma local e uma híbrida', () => {
  assert.equal(OPERATOR.length, 2);
  assert.deepEqual(OPERATOR[0].requires, ['f0-08-avaliacao']);
  assert.deepEqual(OPERATOR[1].requires, ['b1-gravacao']);
  assert.equal(OPERATOR[0].local, true, 'B1 precisa ser uma produção local, sem internet');
  assert.ok(!OPERATOR[0].requirements.some((r) => ['reach', 'through'].includes(r.check.type)), 'B1 não deve exigir internet');
  assert.ok(OPERATOR[1].requirements.some((r) => r.check.type === 'reach'), 'B2 precisa validar a transmissão');
  for (const b of OPERATOR) {
    assert.equal(b.chapter, 'Operador de montagem');
    for (const [tag, fn] of [['ref', REFERENCES[b.id]], ['alt', ALTERNATIVES[b.id]]]) {
      assert.equal(typeof fn, 'function', `${b.id} sem ${tag}`);
      const state = fn();
      assertMount(state, `operator-${tag}`);
      const ev = evaluate(CATALOG, state, b);
      for (const r of ev.reqs) assert.ok(r.ok, `${b.id}/${tag}: falhou ${r.label}`);
      const cost = bill(CATALOG, state).total;
      assert.ok(cost <= b.budget, `${b.id}/${tag}: custo ${cost} acima da verba`);
      assert.equal(stars(CATALOG, state, b, { refCost: cost, mistakes: 0 }).stars, 3);
      assert.equal(findProblem(CATALOG, state, b), null);
    }
  }
});

test('fases: montagem alternativa cumpre tudo, cabe na verba e não é cópia da referência', () => {
  const ids = Object.keys(ALTERNATIVES);
  assert.ok(ids.length > 0, 'nenhuma montagem alternativa registrada');
  for (const id of ids) {
    const b = ALL_PHASES.find((x) => x.id === id);
    assert.ok(b, `${id}: alternativa de fase inexistente`);
    const state = ALTERNATIVES[id]();
    assert.ok(state.devices.length > 0, `${id}: alternativa vazia`);
    assertMount(state, 'alternativa');
    const ev = evaluate(CATALOG, state, b);
    for (const r of ev.reqs) assert.ok(r.ok, `${id}: alternativa falhou ${r.label} (${r.detail})`);
    const custo = bill(CATALOG, state).total;
    if (b.budget != null) assert.ok(custo <= b.budget, `${id}: alternativa custa ${custo}, acima da verba ${b.budget}`);
    assert.equal(stars(CATALOG, state, b, { refCost: custo, mistakes: 0 }).stars, 3, `${id}: alternativa não tira 3 estrelas`);
    assert.equal(findProblem(CATALOG, state, b), null, `${id}: findProblem aponta erro na alternativa`);
    const refTipos = [...new Set(REFERENCES[id]().devices.map((d) => d.type))].sort();
    const altTipos = [...new Set(state.devices.map((d) => d.type))].sort();
    assert.notDeepEqual(altTipos, refTipos, `${id}: alternativa usa exatamente os mesmos equipamentos da referência`);
  }
});

test('fases: fase nova tem referência e alternativa de montagem', () => {
  const novas = BRIEFINGS.filter((b) => b.minLevel >= 11);
  assert.ok(novas.length > 0, 'o lote precisa liberar ao menos uma fase nova');
  for (const b of novas) {
    assert.equal(typeof REFERENCES[b.id], 'function', `${b.id}: sem solução de referência`);
    assert.equal(typeof ALTERNATIVES[b.id], 'function', `${b.id}: sem montagem alternativa`);
  }
});

test('negativo: sem o distribuidor de áudio a gravação da Fase 11 perde o som', () => {
  const b = BRIEFINGS.find((x) => x.id === 'f11-formatura');
  const state = ALTERNATIVES[b.id]();
  const dist = state.devices.find((d) => d.type === 'dist-audio');
  assert.ok(dist, 'a alternativa precisa do distribuidor de áudio');
  state.devices = state.devices.filter((d) => d.uid !== dist.uid);
  state.cables = state.cables.filter((c) => c.from.uid !== dist.uid && c.to.uid !== dist.uid);
  const req = evaluate(CATALOG, state, b).reqs.find((r) => r.id === 'rec-audio');
  assert.equal(req.ok, false, 'sem o distribuidor a mesa não entrega o master para o gravador');
});

test('fases: UPCOMING não duplica fase implementada', () => {
  const implementadas = new Set(BRIEFINGS.map((b) => b.id));
  for (const u of UPCOMING) {
    assert.ok(!implementadas.has(u.id), `${u.id}: fase já implementada ainda está em UPCOMING`);
    assert.ok(Number.isInteger(u.minLevel) && u.minLevel >= 1, `${u.id}: minLevel inválido`);
  }
});

test('lote P1-003: fase 12 tem conceito próprio (PA + GC + sem fio), sem virar um show', () => {
  const b = BRIEFINGS.find((x) => x.id === 'f12-leilao');
  assert.ok(b, 'a fase 12 precisa existir');
  const checks = b.requirements.map((r) => `${r.check.type}:${r.check.role ?? ''}`);
  assert.ok(checks.includes('reach:mic-wireless'), 'leilão usa microfone sem fio');
  assert.ok(checks.includes('fed:pa-speaker'), 'o salão precisa ouvir pelo PA');
  assert.ok(checks.includes('reach:graphics'), 'o GC mostra lote e lance');
  assert.ok(!checks.includes('reach:return-tv'), 'TV de retorno é do show, não do leilão');
  assert.ok(!checks.some((c) => c === 'via:camera'), 'salão pequeno não exige SDI');
  assert.ok(CATALOG['caixa-ativa'].roles.includes('pa-speaker'), 'caixa ativa é o PA do salão');

  const state = REFERENCES[b.id]();
  const caixa = state.devices.find((d) => d.type === 'caixa-ativa');
  assert.ok(caixa, 'a referência precisa de uma caixa ativa');
  state.devices = state.devices.filter((d) => d.uid !== caixa.uid);
  state.cables = state.cables.filter((c) => c.from.uid !== caixa.uid && c.to.uid !== caixa.uid);
  assert.equal(evaluate(CATALOG, state, b).reqs.find((r) => r.id === 'pa').ok, false, 'sem a caixa o salão não ouve o leiloeiro');
});

test('lote P1-003: fase 13 usa bodypack para a lapela e grava áudio fora da live', () => {
  const b = BRIEFINGS.find((x) => x.id === 'f13-casamento');
  assert.ok(b, 'a fase 13 precisa existir');

  const state = REFERENCES[b.id]();
  const bp = state.devices.find((d) => d.type === 'tx-bodypack');
  assert.ok(bp, 'a referência precisa de bodypack');
  state.devices = state.devices.filter((d) => d.uid !== bp.uid);
  state.cables = state.cables.filter((c) => c.from.uid !== bp.uid && c.to.uid !== bp.uid);
  const ev = evaluate(CATALOG, state, b);
  assert.equal(ev.reqs.find((r) => r.id === 'lapel').ok, false, 'sem bodypack a lapela não chega na mesa');
  assert.equal(ev.reqs.find((r) => r.id === 'bodypack').ok, false, 'sem bodypack não há transmissor de cinto');
  assert.notEqual(findProblem(CATALOG, state, b), null, 'a falta do bodypack precisa aparecer na carta de ajuda');

  const full = REFERENCES[b.id]();
  const rec = full.devices.find((d) => d.type === 'gravador-audio');
  assert.ok(rec, 'a referência precisa do gravador de áudio');
  full.devices = full.devices.filter((d) => d.uid !== rec.uid);
  full.cables = full.cables.filter((c) => c.from.uid !== rec.uid && c.to.uid !== rec.uid);
  assert.equal(evaluate(CATALOG, full, b).reqs.find((r) => r.id === 'rec-audio').ok, false, 'sem gravador não há gravação de conferência');
});

test('lote P1-003: alternativas de F12/F13 trocam o computador por mesa de corte de hardware', () => {
  for (const id of ['f12-leilao', 'f13-casamento']) {
    const types = new Set(ALTERNATIVES[id]().devices.map((d) => d.type));
    assert.ok(types.has('switcher-hdmi-8'), `${id}: a alternativa precisa usar mesa de corte`);
    assert.ok(!types.has('pc'), `${id}: a alternativa não repete o computador de corte`);
    assert.ok(!types.has('cap-hdmi'), `${id}: a alternativa não repete a placa de captura PCIe`);
  }
});

test('negativo: conexão errada e saída com saída são recusadas', () => {
  const state = { devices: [{ uid: 'cam#1', type: 'cam-fixa' }, { uid: 'cam#2', type: 'cam-fixa' }, { uid: 'cap#1', type: 'cap-sdi' }], cables: [] };
  const tipo = canConnect(CATALOG, state, { uid: 'cam#1', port: 'out-hdmi-1' }, { uid: 'cap#1', port: 'in-sdi-1' });
  assert.equal(tipo.ok, false);
  assert.equal(tipo.reason, 'type');
  const dir = canConnect(CATALOG, state, { uid: 'cam#1', port: 'out-hdmi-1' }, { uid: 'cam#2', port: 'out-sdi-1' });
  assert.equal(dir.ok, false);
  assert.equal(dir.reason, 'dir');
});

test('negativo: replay sem câmera na entrada não cumpre o requisito', () => {
  const b = BRIEFINGS.find((x) => x.id === 'f6-futsal');
  const state = REFERENCES[b.id]();
  const replay = state.devices.find((d) => d.type === 'servidor-replay');
  state.cables = state.cables.filter((c) => c.to.uid !== replay.uid);
  const req = evaluate(CATALOG, state, b).reqs.find((r) => r.id === 'replay-in');
  assert.equal(req.ok, false);
});

test('negativo: gravador sem o programa na entrada não cumpre o requisito', () => {
  const b = BRIEFINGS.find((x) => x.id === 'f8-camara');
  const state = REFERENCES[b.id]();
  const rec = state.devices.find((d) => d.type === 'gravador-sdi');
  state.cables = state.cables.filter((c) => c.to.uid !== rec.uid);
  const req = evaluate(CATALOG, state, b).reqs.find((r) => r.id === 'rec');
  assert.equal(req.ok, false);
});

test('negativo: teleprompter sem o corte na entrada não cumpre o requisito', () => {
  const b = BRIEFINGS.find((x) => x.id === 'f9-telejornal');
  const state = REFERENCES[b.id]();
  const tp = state.devices.find((d) => d.type === 'teleprompter');
  state.cables = state.cables.filter((c) => c.to.uid !== tp.uid);
  const req = evaluate(CATALOG, state, b).reqs.find((r) => r.id === 'prompter');
  assert.equal(req.ok, false);
});

test('negativo: notebook direto na internet não passa pelo corte no webinar', () => {
  const b = BRIEFINGS.find((x) => x.id === 'f7-webinar');
  const state = REFERENCES[b.id]();
  const nb = state.devices.find((d) => d.type === 'notebook');
  const net = state.devices.find((d) => d.type === 'local-internet');
  state.cables = state.cables.filter((c) => c.to.uid !== net.uid);
  state.cables.push({ id: 'x', from: { uid: nb.uid, port: 'out-rj45-1' }, to: { uid: net.uid, port: 'in-rj45-1' }, type: 'rj45' });
  const req = evaluate(CATALOG, state, b).reqs.find((r) => r.id === 'slides-corte');
  assert.equal(req.ok, false);
});

test('negativo: sem caminho para a internet a fase não passa', () => {
  const b = BRIEFINGS.find((x) => x.id === 'f7-webinar');
  const state = REFERENCES[b.id]();
  const net = state.devices.find((d) => CATALOG[d.type].roles.includes('internet'));
  state.cables = state.cables.filter((c) => c.to.uid !== net.uid);
  const ev = evaluate(CATALOG, state, b);
  assert.equal(ev.allOk, false);
});

test('abstração: switcher com encoder integrado não substitui encoder separado', () => {
  const state = {
    devices: [
      { uid: 'sw', type: 'switcher-encoder' }, { uid: 'cam', type: 'cam-fixa' },
      { uid: 'net', type: 'local-internet' }, { uid: 'ac', type: 'local-tomada' },
    ],
    cables: [
      { id: 'a1', from: { uid: 'ac', port: 'out-ac-1' }, to: { uid: 'sw', port: 'in-ac-1' }, type: 'ac' },
      { id: 'a2', from: { uid: 'ac', port: 'out-ac-2' }, to: { uid: 'cam', port: 'in-ac-1' }, type: 'ac' },
      { id: 'v1', from: { uid: 'cam', port: 'out-hdmi-1' }, to: { uid: 'sw', port: 'in-hdmi-1' }, type: 'hdmi' },
      { id: 'n1', from: { uid: 'sw', port: 'out-rj45-1' }, to: { uid: 'net', port: 'in-rj45-1' }, type: 'rj45' },
    ],
  };
  const b = BRIEFINGS.find((x) => x.id === 'f9-telejornal');
  const req = evaluate(CATALOG, state, b).reqs.find((r) => r.check.type === 'through');
  assert.equal(req.ok, false, 'switcher com encoder integrado não pode contar como encoder separado');
});

test('abstração: playback, PTZ e GC não têm porta de programa em rede', () => {
  for (const id of ['servidor-playback', 'cam-ptz', 'gerador-caracteres']) {
    assert.ok(CATALOG[id].ports.every((p) => p.type !== 'rj45'), `${id}: RJ45 indevido para programa`);
  }
});

test('negativo: sem o monitor o requisito de multiview não passa', () => {
  const b = BRIEFINGS.find((x) => x.id === 'f7-webinar');
  const state = REFERENCES[b.id]();
  const mon = state.devices.find((d) => d.type === 'monitor');
  state.devices = state.devices.filter((d) => d.uid !== mon.uid);
  state.cables = state.cables.filter((c) => c.from.uid !== mon.uid && c.to.uid !== mon.uid);
  const req = evaluate(CATALOG, state, b).reqs.find((r) => r.check.type === 'monitor');
  assert.equal(req.ok, false);
});


// --- Lote P1-001: os itens novos precisam funcionar no motor, não só existir na lista ---
const bench = (pairs) => ({ devices: pairs.map(([uid, type]) => ({ uid, type })), cables: [] });
const wire = (state, from, to) => {
  const d = state.devices.find((x) => x.uid === from.uid);
  const p = CATALOG[d.type].ports.find((x) => x.id === from.port);
  state.cables.push({ id: `c${state.cables.length + 1}`, from, to, type: p.type });
  return state;
};

test('lote P1-001: distribuidores levam o mesmo sinal para vários destinos', () => {
  const audio = bench([
    ['tomada', 'local-tomada'], ['palco', 'local-tomada-palco'],
    ['mic', 'mic-fio'], ['dist', 'dist-audio'], ['mesa', 'mesa-som'], ['iface', 'interface'], ['grav', 'gravador-audio'],
  ]);
  wire(audio, { uid: 'tomada', port: 'out-ac-1' }, { uid: 'dist', port: 'in-ac-1' });
  wire(audio, { uid: 'tomada', port: 'out-ac-2' }, { uid: 'mesa', port: 'in-ac-1' });
  wire(audio, { uid: 'tomada', port: 'out-ac-3' }, { uid: 'iface', port: 'in-ac-1' });
  wire(audio, { uid: 'palco', port: 'out-ac-1' }, { uid: 'grav', port: 'in-ac-1' });
  wire(audio, { uid: 'mic', port: 'out-xlr-1' }, { uid: 'dist', port: 'in-xlr-1' });
  wire(audio, { uid: 'dist', port: 'out-xlr-1' }, { uid: 'mesa', port: 'in-xlr-1' });
  wire(audio, { uid: 'dist', port: 'out-xlr-2' }, { uid: 'iface', port: 'in-xlr-1' });
  wire(audio, { uid: 'dist', port: 'out-xlr-3' }, { uid: 'grav', port: 'in-xlr-1' });
  const active = computeActive(CATALOG, audio);
  for (const uid of ['dist', 'mesa', 'iface', 'grav']) assert.ok(active.get(uid), `${uid} deveria estar ativo`);
  const fed = fedFromMics(CATALOG, audio, active);
  for (const uid of ['mesa', 'iface', 'grav']) assert.ok(fed.has(uid), `o áudio do microfone deveria chegar em ${uid}`);
  assert.equal(bill(CATALOG, audio).cables.xlr, 4, 'o distribuidor não inventa cabo: conta os 4 XLR ligados');

  const video = bench([
    ['tomada', 'local-tomada'], ['palco', 'local-tomada-palco'],
    ['cam', 'cam-broadcast'], ['da', 'da-sdi'], ['sw', 'switcher-sdi'], ['mon', 'monitor-sdi'], ['rec', 'gravador-sdi'], ['net', 'local-internet'],
  ]);
  wire(video, { uid: 'tomada', port: 'out-ac-1' }, { uid: 'da', port: 'in-ac-1' });
  wire(video, { uid: 'tomada', port: 'out-ac-2' }, { uid: 'sw', port: 'in-ac-1' });
  wire(video, { uid: 'tomada', port: 'out-ac-3' }, { uid: 'mon', port: 'in-ac-1' });
  wire(video, { uid: 'palco', port: 'out-ac-1' }, { uid: 'cam', port: 'in-ac-1' });
  wire(video, { uid: 'palco', port: 'out-ac-2' }, { uid: 'rec', port: 'in-ac-1' });
  wire(video, { uid: 'cam', port: 'out-sdi-1' }, { uid: 'da', port: 'in-sdi-1' });
  wire(video, { uid: 'da', port: 'out-sdi-1' }, { uid: 'sw', port: 'in-sdi-1' });
  wire(video, { uid: 'da', port: 'out-sdi-2' }, { uid: 'mon', port: 'in-sdi-1' });
  wire(video, { uid: 'da', port: 'out-sdi-3' }, { uid: 'rec', port: 'in-sdi-1' });
  wire(video, { uid: 'sw', port: 'out-rj45-1' }, { uid: 'net', port: 'in-rj45-1' });
  const air = onAir(CATALOG, video);
  for (const uid of ['cam', 'da', 'sw']) assert.ok(air.has(uid), `${uid} deveria estar no ar`);
  assert.ok(computeActive(CATALOG, video).get('mon'), 'o monitor deveria receber o sinal do distribuidor');
  assert.ok(computeActive(CATALOG, video).get('rec'), 'o gravador deveria receber o sinal do distribuidor');
  const ocupada = canConnect(CATALOG, video, { uid: 'da', port: 'out-sdi-1' }, { uid: 'mon', port: 'in-sdi-1' });
  assert.equal(ocupada.reason, 'busy', 'uma saída do distribuidor só liga num destino');
});

test('lote P1-001: monitor de campo exige pilha e captura SDI entra no notebook', () => {
  const campo = bench([['cam', 'cam-fixa'], ['mon', 'monitor-campo'], ['pilhas', 'pilhas'], ['tomada', 'local-tomada']]);
  wire(campo, { uid: 'tomada', port: 'out-ac-1' }, { uid: 'cam', port: 'in-ac-1' });
  wire(campo, { uid: 'cam', port: 'out-hdmi-1' }, { uid: 'mon', port: 'in-hdmi-1' });
  let active = computeActive(CATALOG, campo);
  assert.equal(active.get('mon'), false, 'monitor de campo sem pilha não funciona');
  assert.deepEqual(missing(CATALOG, campo, 'mon', active), ['Sem pilhas']);
  wire(campo, { uid: 'pilhas', port: 'out-pilha-1' }, { uid: 'mon', port: 'in-pilha-1' });
  active = computeActive(CATALOG, campo);
  assert.equal(active.get('mon'), true, 'com pilha o monitor de campo liga');

  const cap = bench([
    ['cam', 'cam-broadcast'], ['cap', 'captura-sdi-usb'], ['nb', 'notebook'], ['net', 'local-internet'], ['tomada', 'local-tomada'],
  ]);
  wire(cap, { uid: 'tomada', port: 'out-ac-1' }, { uid: 'cam', port: 'in-ac-1' });
  wire(cap, { uid: 'tomada', port: 'out-ac-2' }, { uid: 'nb', port: 'in-ac-1' });
  wire(cap, { uid: 'cam', port: 'out-sdi-1' }, { uid: 'cap', port: 'in-sdi-1' });
  wire(cap, { uid: 'cap', port: 'out-usb-1' }, { uid: 'nb', port: 'in-usb-1' });
  wire(cap, { uid: 'nb', port: 'out-rj45-1' }, { uid: 'net', port: 'in-rj45-1' });
  const air = onAir(CATALOG, cap);
  for (const uid of ['cam', 'cap', 'nb']) assert.ok(air.has(uid), `${uid} deveria estar no ar pela captura SDI → USB`);
});

test('negativo: gravador de áudio não substitui o gravador do programa', () => {
  const b = BRIEFINGS.find((x) => x.id === 'f8-camara');
  const state = REFERENCES[b.id]();
  const rec = state.devices.find((d) => d.type === 'gravador-sdi');
  state.devices = state.devices.filter((d) => d.uid !== rec.uid);
  state.cables = state.cables.filter((c) => c.from.uid !== rec.uid && c.to.uid !== rec.uid);
  const free = (uid, dir, type) => {
    const d = state.devices.find((x) => x.uid === uid);
    return CATALOG[d.type].ports.find((p) => p.dir === dir && p.type === type
      && !state.cables.some((c) => (c.from.uid === uid && c.from.port === p.id) || (c.to.uid === uid && c.to.port === p.id)));
  };
  const mesa = state.devices.find((d) => d.type === 'mesa-som');
  const regua = state.devices.find((d) => d.type === 'regua');
  const out = free(mesa.uid, 'out', 'xlr'), ac = free(regua.uid, 'out', 'ac');
  assert.ok(out && ac, 'a referência precisa deixar uma saída XLR e uma tomada livres');
  state.devices.push({ uid: 'aud#99', type: 'gravador-audio' });
  state.cables.push({ id: 'aud-xlr', from: { uid: mesa.uid, port: out.id }, to: { uid: 'aud#99', port: 'in-xlr-1' }, type: 'xlr' });
  state.cables.push({ id: 'aud-ac', from: { uid: regua.uid, port: ac.id }, to: { uid: 'aud#99', port: 'in-ac-1' }, type: 'ac' });
  assert.equal(computeActive(CATALOG, state).get('aud#99'), true, 'o gravador de áudio está ligado');
  assert.equal(evaluate(CATALOG, state, b).reqs.find((r) => r.id === 'rec').ok, false, 'gravar áudio não é gravar o programa de vídeo');
});

// --- Lote P1-004: utilidades de áudio novas, sem clonar dist-audio/amp-fone ---
const P1004 = ['splitter-mic', 'stagebox-analogico', 'ifb-tx', 'ifb-rx', 'amp-fone-rack'];

test('lote P1-004: utilidades de áudio novas, portas únicas e sem substituir o que já existia', () => {
  for (const id of P1004) assert.ok(CATALOG[id], `equipamento ausente: ${id}`);
  // Os itens que a tarefa citava e já estavam no catálogo continuam lá, sem clone.
  assert.ok(CATALOG['dist-audio'], 'o distribuidor de áudio já existente não pode sumir');
  assert.ok(CATALOG['amp-fone'], 'o amplificador de fones de 4 saídas não pode sumir');
  assert.ok(CATALOG['ifb-tx'].roles.includes('ifb-tx'), 'a estação IFB precisa do role próprio');
  assert.ok(CATALOG['ifb-rx'].roles.includes('headphone'), 'o receptor IFB conta como retorno de fone');
  // Nenhum item novo repete a assinatura de portas de um equipamento existente.
  const sig = (e) => e.ports.map((p) => `${p.dir}:${p.type}:${p.req ? 'req' : ''}`).sort().join('|');
  for (const id of P1004) {
    const iguais = EQUIPMENT.filter((e) => e.id !== id && sig(e) === sig(CATALOG[id])).map((e) => e.id);
    assert.deepEqual(iguais, [], `${id}: portas idênticas a ${iguais.join(', ')}`);
  }
});

test('lote P1-004: splitter de microfone leva o mesmo sinal para dois destinos', () => {
  const s = bench([
    ['tomada', 'local-tomada'], ['mic', 'mic-fio'], ['split', 'splitter-mic'],
    ['mesa', 'mesa-som'], ['iface', 'interface'],
  ]);
  wire(s, { uid: 'tomada', port: 'out-ac-1' }, { uid: 'mesa', port: 'in-ac-1' });
  wire(s, { uid: 'tomada', port: 'out-ac-2' }, { uid: 'iface', port: 'in-ac-1' });
  wire(s, { uid: 'mic', port: 'out-xlr-1' }, { uid: 'split', port: 'in-xlr-1' });
  wire(s, { uid: 'split', port: 'out-xlr-1' }, { uid: 'mesa', port: 'in-xlr-1' });
  wire(s, { uid: 'split', port: 'out-xlr-2' }, { uid: 'iface', port: 'in-xlr-1' });
  const active = computeActive(CATALOG, s);
  assert.ok(active.get('split'), 'o splitter passivo não precisa de energia e deve estar ativo');
  for (const uid of ['mesa', 'iface']) assert.ok(active.get(uid), `${uid} deveria estar ativo`);
  const fed = fedFromMics(CATALOG, s, active);
  for (const uid of ['mesa', 'iface']) assert.ok(fed.has(uid), `o áudio do microfone deveria chegar em ${uid}`);
  assert.equal(bill(CATALOG, s).cables.xlr, 3, 'o splitter não inventa cabo: conta os 3 XLR ligados');
});

test('lote P1-004: stagebox recolhe vários microfones e entrega o áudio à mesa', () => {
  const s = bench([
    ['tomada', 'local-tomada'], ['mic1', 'mic-fio'], ['mic2', 'mic-lapela'],
    ['box', 'stagebox-analogico'], ['mesa', 'mesa-som'],
  ]);
  wire(s, { uid: 'tomada', port: 'out-ac-1' }, { uid: 'box', port: 'in-ac-1' });
  wire(s, { uid: 'tomada', port: 'out-ac-2' }, { uid: 'mesa', port: 'in-ac-1' });
  wire(s, { uid: 'mic1', port: 'out-xlr-1' }, { uid: 'box', port: 'in-xlr-1' });
  wire(s, { uid: 'mic2', port: 'out-xlr-1' }, { uid: 'box', port: 'in-xlr-2' });
  wire(s, { uid: 'box', port: 'out-xlr-1' }, { uid: 'mesa', port: 'in-xlr-1' });
  wire(s, { uid: 'box', port: 'out-xlr-2' }, { uid: 'mesa', port: 'in-xlr-2' });
  const active = computeActive(CATALOG, s);
  assert.ok(active.get('box'), 'o stagebox ligado na tomada deveria estar ativo');
  assert.ok(active.get('mesa'), 'a mesa deveria estar ativa');
  assert.ok(fedFromMics(CATALOG, s, active).has('mesa'), 'o áudio dos microfones deveria chegar na mesa pelo stagebox');
  // Sem energia o stagebox para o som mesmo com os microfones plugados.
  s.cables = s.cables.filter((c) => !(c.to.uid === 'box' && c.type === 'ac'));
  assert.equal(computeActive(CATALOG, s).get('box'), false, 'stagebox sem energia não repassa o som');
});

test('lote P1-004: IFB leva o programa da mesa ao ponto de ouvido do apresentador', () => {
  const s = bench([
    ['tomada', 'local-tomada'], ['mic', 'mic-fio'], ['mesa', 'mesa-som'],
    ['ifbtx', 'ifb-tx'], ['ifbrx', 'ifb-rx'], ['pilhas', 'pilhas'], ['fone', 'fone'],
  ]);
  wire(s, { uid: 'tomada', port: 'out-ac-1' }, { uid: 'mesa', port: 'in-ac-1' });
  wire(s, { uid: 'tomada', port: 'out-ac-2' }, { uid: 'ifbtx', port: 'in-ac-1' });
  wire(s, { uid: 'mic', port: 'out-xlr-1' }, { uid: 'mesa', port: 'in-xlr-1' });
  wire(s, { uid: 'mesa', port: 'out-xlr-1' }, { uid: 'ifbtx', port: 'in-xlr-1' });
  wire(s, { uid: 'ifbtx', port: 'out-rf-1' }, { uid: 'ifbrx', port: 'in-rf-1' });
  wire(s, { uid: 'pilhas', port: 'out-pilha-1' }, { uid: 'ifbrx', port: 'in-pilha-1' });
  wire(s, { uid: 'ifbrx', port: 'out-fone-1' }, { uid: 'fone', port: 'in-fone-1' });
  const active = computeActive(CATALOG, s);
  for (const uid of ['ifbtx', 'ifbrx', 'fone']) assert.ok(active.get(uid), `${uid} deveria estar ativo`);
  const fed = fedFromMics(CATALOG, s, active);
  assert.ok(fed.has('ifbrx'), 'o som deveria chegar no receptor IFB');
  assert.ok(fed.has('fone'), 'o som deveria chegar no fone do apresentador');
  // Sem pilha o receptor IFB não liga.
  s.cables = s.cables.filter((c) => !(c.to.uid === 'ifbrx' && c.type === 'pilha'));
  assert.equal(computeActive(CATALOG, s).get('ifbrx'), false, 'receptor IFB sem pilha não funciona');
  assert.deepEqual(missing(CATALOG, s, 'ifbrx', computeActive(CATALOG, s)), ['Sem pilhas']);
});

test('lote P1-004: amp de fones de rack distribui o retorno para vários fones', () => {
  const s = bench([
    ['tomada', 'local-tomada'], ['mic', 'mic-fio'], ['mesa', 'mesa-som'],
    ['amp', 'amp-fone-rack'], ['f1', 'fone'], ['f2', 'fone'], ['f3', 'fone'],
  ]);
  wire(s, { uid: 'tomada', port: 'out-ac-1' }, { uid: 'mesa', port: 'in-ac-1' });
  wire(s, { uid: 'tomada', port: 'out-ac-2' }, { uid: 'amp', port: 'in-ac-1' });
  wire(s, { uid: 'mic', port: 'out-xlr-1' }, { uid: 'mesa', port: 'in-xlr-1' });
  wire(s, { uid: 'mesa', port: 'out-xlr-2' }, { uid: 'amp', port: 'in-xlr-1' });
  for (const [i, f] of [['1', 'f1'], ['2', 'f2'], ['3', 'f3']]) wire(s, { uid: 'amp', port: `out-fone-${i}` }, { uid: f, port: 'in-fone-1' });
  const fed = fedFromMics(CATALOG, s, computeActive(CATALOG, s));
  for (const uid of ['f1', 'f2', 'f3']) assert.ok(fed.has(uid), `o retorno deveria chegar em ${uid}`);
  assert.equal(bill(CATALOG, s).cables.fone, 3, 'o amp de rack não inventa cabo: conta os 3 fones ligados');
});

// --- Lote P1-005: F14–F16 precisam funcionar no motor, não só existir no briefing ---
const withoutDevice = (state, uid) => {
  state.devices = state.devices.filter((d) => d.uid !== uid);
  state.cables = state.cables.filter((c) => c.from.uid !== uid && c.to.uid !== uid);
  return state;
};

test('lote P1-005: entrevista usa bodypack e IFB, sem atalho pelo fone com fio', () => {
  const b = BRIEFINGS.find((x) => x.id === 'f14-entrevista');
  assert.ok(b, 'a fase 14 precisa existir');
  const ref = REFERENCES[b.id]();
  const bp = ref.devices.find((d) => d.type === 'tx-bodypack');
  assert.ok(bp, 'a referência precisa de bodypack para as lapelas');
  const semBp = withoutDevice(REFERENCES[b.id](), bp.uid);
  const evBp = evaluate(CATALOG, semBp, b);
  assert.equal(evBp.reqs.find((r) => r.id === 'lapel').ok, false, 'sem bodypack a lapela não chega na mesa');
  assert.equal(evBp.reqs.find((r) => r.id === 'bodypack').ok, false, 'sem bodypack não há transmissor de cinto');

  const ifbRx = ref.devices.find((d) => d.type === 'ifb-rx');
  assert.ok(ifbRx, 'a referência precisa do receptor IFB');
  const semIfbRx = withoutDevice(REFERENCES[b.id](), ifbRx.uid);
  assert.equal(evaluate(CATALOG, semIfbRx, b).reqs.find((r) => r.id === 'return').ok, false, 'sem o receptor IFB o apresentador não ouve o programa');
  assert.equal(CATALOG['ifb-rx'].roles.includes('headphone'), true, 'o receptor IFB conta como retorno de fone');
});

test('lote P1-005: podcast com 4 participantes exige 4 retornos e gravação separada', () => {
  const b = BRIEFINGS.find((x) => x.id === 'f15-podcast-4');
  assert.ok(b, 'a fase 15 precisa existir');
  const ref = REFERENCES[b.id]();
  assert.equal(ref.devices.filter((d) => d.type === 'mic-fio').length, 4, 'a referência precisa de 4 microfones');
  assert.equal(ref.devices.filter((d) => d.type === 'tripe-mic').length, 4, 'um pedestal por microfone');

  const amp = ref.devices.find((d) => d.type === 'amp-fone-rack');
  assert.ok(amp, 'a referência precisa do amplificador de fones de rack');
  const semAmp = withoutDevice(REFERENCES[b.id](), amp.uid);
  assert.equal(evaluate(CATALOG, semAmp, b).reqs.find((r) => r.id === 'returns').ok, false, 'sem o amplificador o retorno não chega nos quatro fones');

  const rec = ref.devices.find((d) => d.type === 'gravador-audio');
  assert.ok(rec, 'a referência precisa do gravador de áudio');
  const semRec = withoutDevice(REFERENCES[b.id](), rec.uid);
  assert.equal(evaluate(CATALOG, semRec, b).reqs.find((r) => r.id === 'rec-audio').ok, false, 'sem gravador não há gravação do episódio');
});

test('lote P1-005: congresso exige SDI do fundo, stagebox e PA separado do retorno', () => {
  const b = BRIEFINGS.find((x) => x.id === 'f16-congresso');
  assert.ok(b, 'a fase 16 precisa existir');
  const ref = REFERENCES[b.id]();
  const box = ref.devices.find((d) => d.type === 'stagebox-analogico');
  assert.ok(box, 'a referência precisa do stagebox');
  const semBox = withoutDevice(REFERENCES[b.id](), box.uid);
  const evBox = evaluate(CATALOG, semBox, b);
  assert.equal(evBox.reqs.find((r) => r.id === 'stagebox').ok, false, 'sem stagebox o áudio do palco não passa por ele');
  assert.equal(evBox.reqs.find((r) => r.id === 'mics').ok, false, 'sem stagebox os microfones do palco não chegam no ar');

  // Sem o cabo SDI (mas com um HDMI no lugar) a câmera ainda chega, porém não conta para o requisito de SDI.
  const state = REFERENCES[b.id]();
  const sw = state.devices.find((d) => d.type === 'switcher-hibrido');
  const camFundo = state.devices.find((d) => state.cables.some((c) => c.from.uid === d.uid && c.type === 'sdi'));
  assert.ok(camFundo, 'a referência precisa de uma câmera saindo por SDI');
  state.cables = state.cables.filter((c) => !(c.from.uid === camFundo.uid && c.type === 'sdi'));
  state.cables.push({ id: 'hdmi-fundo', from: { uid: camFundo.uid, port: 'out-hdmi-1' }, to: { uid: sw.uid, port: 'in-hdmi-2' }, type: 'hdmi' });
  const evSdi = evaluate(CATALOG, state, b);
  assert.equal(evSdi.reqs.find((r) => r.id === 'cams').ok, true, 'a câmera ainda chega pelo HDMI');
  assert.equal(evSdi.reqs.find((r) => r.id === 'sdi').ok, false, 'sem cabo SDI o requisito de câmera longe não passa');

  // Retorno não é PA: a caixa do palco e a caixa da plateia são requisitos separados.
  const ref2 = REFERENCES[b.id]();
  const pa = ref2.devices.find((d) => d.type === 'caixa-ativa');
  assert.ok(pa, 'a referência precisa do PA do auditório');
  assert.equal(CATALOG['caixa-ativa'].roles.includes('pa-speaker'), true);
  const semPa = withoutDevice(REFERENCES[b.id](), pa.uid);
  assert.equal(evaluate(CATALOG, semPa, b).reqs.find((r) => r.id === 'pa').ok, false, 'sem o PA a plateia não ouve');
  assert.equal(evaluate(CATALOG, semPa, b).reqs.find((r) => r.id === 'returns').ok, true, 'o retorno do palco continua funcionando sem o PA');
});

test('lote P1-005: alternativas trocam a família de vídeo da referência', () => {
  for (const id of ['f14-entrevista', 'f15-podcast-4']) {
    const types = new Set(ALTERNATIVES[id]().devices.map((d) => d.type));
    assert.ok(types.has('switcher') || types.has('switcher-hdmi-8'), `${id}: a alternativa precisa usar mesa de corte`);
    assert.ok(!types.has('pc'), `${id}: a alternativa não repete o computador de corte`);
    assert.ok(!types.has('cap-hdmi'), `${id}: a alternativa não repete a placa de captura PCIe`);
  }
  const f16 = new Set(ALTERNATIVES['f16-congresso']().devices.map((d) => d.type));
  assert.ok(f16.has('pc') && f16.has('cap-sdi') && f16.has('cap-hdmi'), 'a alternativa da F16 usa computador com placas SDI e HDMI');
  assert.ok(!f16.has('switcher-hibrido'), 'a alternativa da F16 não repete a mesa híbrida');
});

test('lote de variantes funcionais: stagebox 16, splitter 1→3, decoder e bonding levam sinal de verdade', () => {
  // Stagebox de 16 canais + splitter de 3 saídas: o áudio dos microfones chega em dois destinos.
  const audio = bench([
    ['tomada', 'local-tomada'], ['mic1', 'mic-fio'], ['mic2', 'mic-lapela'],
    ['box', 'stagebox-16'], ['split', 'splitter-mic-3'], ['mesa', 'mesa-som'], ['iface', 'interface-2'],
  ]);
  wire(audio, { uid: 'tomada', port: 'out-ac-1' }, { uid: 'box', port: 'in-ac-1' });
  wire(audio, { uid: 'tomada', port: 'out-ac-2' }, { uid: 'mesa', port: 'in-ac-1' });
  wire(audio, { uid: 'tomada', port: 'out-ac-3' }, { uid: 'iface', port: 'in-ac-1' });
  wire(audio, { uid: 'mic1', port: 'out-xlr-1' }, { uid: 'box', port: 'in-xlr-1' });
  wire(audio, { uid: 'mic2', port: 'out-xlr-1' }, { uid: 'box', port: 'in-xlr-2' });
  wire(audio, { uid: 'box', port: 'out-xlr-1' }, { uid: 'split', port: 'in-xlr-1' });
  wire(audio, { uid: 'split', port: 'out-xlr-1' }, { uid: 'mesa', port: 'in-xlr-1' });
  wire(audio, { uid: 'split', port: 'out-xlr-2' }, { uid: 'iface', port: 'in-xlr-1' });
  wire(audio, { uid: 'split', port: 'out-xlr-3' }, { uid: 'mesa', port: 'in-xlr-2' });
  const audioActive = computeActive(CATALOG, audio);
  for (const uid of ['box', 'split', 'mesa', 'iface']) assert.ok(audioActive.get(uid), `${uid} deveria estar ativo`);
  const audioFed = fedFromMics(CATALOG, audio, audioActive);
  for (const uid of ['mesa', 'iface']) assert.ok(audioFed.has(uid), `o áudio dos microfones deveria chegar em ${uid}`);
  assert.equal(bill(CATALOG, audio).cables.xlr, 6, 'o stagebox e o splitter não inventam cabo');

  // Encoder → switch → decoder → monitor: o decoder devolve vídeo HDMI para a tela.
  const video = bench([
    ['tomada', 'local-tomada'], ['palco', 'local-tomada-palco'], ['cam', 'cam-fixa'],
    ['enc', 'encoder-hdmi'], ['sw', 'switch-rede-16'], ['dec', 'decoder-hdmi'],
    ['mon', 'monitor'], ['net', 'local-internet'],
  ]);
  wire(video, { uid: 'palco', port: 'out-ac-1' }, { uid: 'cam', port: 'in-ac-1' });
  wire(video, { uid: 'palco', port: 'out-ac-2' }, { uid: 'enc', port: 'in-ac-1' });
  wire(video, { uid: 'palco', port: 'out-ac-3' }, { uid: 'sw', port: 'in-ac-1' });
  wire(video, { uid: 'palco', port: 'out-ac-4' }, { uid: 'dec', port: 'in-ac-1' });
  wire(video, { uid: 'tomada', port: 'out-ac-1' }, { uid: 'mon', port: 'in-ac-1' });
  wire(video, { uid: 'cam', port: 'out-hdmi-1' }, { uid: 'enc', port: 'in-hdmi-1' });
  wire(video, { uid: 'enc', port: 'out-rj45-1' }, { uid: 'sw', port: 'in-rj45-1' });
  wire(video, { uid: 'sw', port: 'out-rj45-1' }, { uid: 'dec', port: 'in-rj45-1' });
  wire(video, { uid: 'sw', port: 'out-rj45-2' }, { uid: 'net', port: 'in-rj45-1' });
  wire(video, { uid: 'dec', port: 'out-hdmi-1' }, { uid: 'mon', port: 'in-hdmi-1' });
  const videoActive = computeActive(CATALOG, video);
  for (const uid of ['enc', 'sw', 'dec', 'mon']) assert.ok(videoActive.get(uid), `${uid} deveria estar ativo`);
  assert.ok(onAir(CATALOG, video).has('enc'), 'o encoder precisa chegar na internet pelo switch');

  // Bonding com dois links também é um destino de internet válido.
  const bonding = bench([
    ['palco', 'local-tomada-palco'], ['cam', 'cam-fixa'], ['sw', 'switcher'], ['modem', 'modem-bonding'],
  ]);
  wire(bonding, { uid: 'palco', port: 'out-ac-1' }, { uid: 'cam', port: 'in-ac-1' });
  wire(bonding, { uid: 'palco', port: 'out-ac-2' }, { uid: 'sw', port: 'in-ac-1' });
  wire(bonding, { uid: 'palco', port: 'out-ac-3' }, { uid: 'modem', port: 'in-ac-1' });
  wire(bonding, { uid: 'cam', port: 'out-hdmi-1' }, { uid: 'sw', port: 'in-hdmi-1' });
  wire(bonding, { uid: 'sw', port: 'out-rj45-1' }, { uid: 'modem', port: 'in-rj45-1' });
  assert.ok(onAir(CATALOG, bonding).has('sw'), 'o programa precisa chegar na internet pelo modem de bonding');
  assert.ok(CATALOG['modem-bonding'].roles.includes('internet'), 'bonding é uma saída de internet');
});
