// Integridade do catálogo (portas, roles, taxonomia e equipamentos). Roda junto com npm test.
// Veio do trabalho do Eddy (PR #30), só a parte de catálogo. Os testes de fases novas (F5+, C, A/B,
// operador, alternativas) entram junto com as fases nos PRs seguintes.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { CATALOG, CATEGORIES, EQUIPMENT } from '../src/data/equipment.js';
import { ROLES } from '../src/data/roles.js';
import { BRIEFINGS } from '../src/data/briefings.js';
import { PORTS, UTILITY, CONTROL, carriesProgram, carriesAudio, PHYSICAL_CABLES } from '../src/data/ports.js';
import { DEPARTMENTS, departmentById, categoryById } from '../src/data/taxonomy.js';
import { bill, canConnect, computeActive, fedFromMics, missing, onAir } from '../src/engine/graph.js';
import { LANGS, tx } from '../src/i18n/i18n.js';

// Texto de dados no idioma base (pt), venha como string ou { pt, en, es }.
const pt = (v) => tx(v, 'pt');

const iconIndex = JSON.parse(readFileSync(fileURLToPath(new URL('../assets/icons/index.json', import.meta.url)), 'utf8'));
const iconPaths = new Set(Object.entries(iconIndex).flatMap(([cat, names]) => names.map((name) => `${cat}/${name}`)));
// Ícones de traço definidos em src/ui/icons.js (chaves do objeto I).
const iconsSrc = readFileSync(fileURLToPath(new URL('../src/ui/icons.js', import.meta.url)), 'utf8');
const strokeIcons = new Set([...iconsSrc.matchAll(/^\s{2}([a-zA-Z]+):\s/gm)].map((m) => m[1]));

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
    assert.ok(pt(e.name).trim(), `${e.id}: sem nome`);
    assert.ok(pt(e.desc).trim(), `${e.id}: sem descrição didática`);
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
    assert.ok(c.subcategories.includes(e.subcategory), `${e.id}: subcategoria inválida (${pt(e.subcategory)})`);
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
  assert.equal(pt(CATALOG['modem-bonding'].subcategory), 'Bonding');
  assert.equal(pt(CATALOG['di-passivo'].subcategory), 'DI');
  assert.equal(pt(CATALOG['splitter-mic-3'].subcategory), 'Splitter');
  assert.equal(pt(CATALOG['stagebox-16'].subcategory), 'Stagebox');
  assert.equal(pt(CATALOG['amp-palco'].subcategory), 'Amplificador');
  assert.equal(pt(CATALOG['caixa-ativa-12'].subcategory), 'Caixa ativa');
  assert.equal(CATALOG['monitor-4k'].category, 'monitoracao');
  assert.equal(CATALOG['tripe-pesado'].kind, 'support');
  assert.equal(CATALOG['rack-24u'].department, 'estrutura');
  assert.equal(CATALOG['truss-3m'].category, 'truss');
  assert.equal(pt(CATALOG['regua-8'].capacity), '8 tomadas');
  assert.equal(pt(CATALOG['nobreak-2kva'].capacity), '6 tomadas');
  assert.equal(pt(CATALOG['gerador-8'].capacity), '8 tomadas');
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

test('catálogo: ícone de traço declarado existe em src/ui/icons.js', () => {
  for (const e of EQUIPMENT) assert.ok(strokeIcons.has(e.icon), `${e.id}: ícone inexistente em icons.js (${e.icon})`);
});

test('catálogo: itens da main continuam com id, role e portas que as fases e os saves usam', () => {
  const legado = ['cam-fixa', 'cam-mirrorless', 'lente', 'conv-hdmi-sdi', 'conv-sdi-hdmi', 'cap-sdi', 'cap-hdmi', 'cap-usb',
    'switcher', 'monitor', 'dist-hdmi', 'tv-retorno', 'pc', 'notebook', 'pc-encoder', 'pc-projecao', 'mic-sf', 'mic-rx',
    'mic-fio', 'mic-amb', 'pilhas', 'interface', 'mesa-som', 'amp-fone', 'fone', 'roteador', 'regua', 'tripe', 'tripe-mic',
    'operador', 'cinegrafista', 'tecnico-audio', 'local-tomada', 'local-tomada-palco', 'local-internet', 'local-mesa-pa', 'local-telao'];
  assert.deepEqual(legado.filter((id) => !CATALOG[id]), [], 'equipamento antigo sumiu');
  assert.ok(CATALOG['mesa-som'].roles.includes('audio-mixer'));
  assert.deepEqual(CATALOG['mesa-som'].ports.filter((p) => p.dir === 'out' && p.type === 'xlr').map((p) => pt(p.label)), ['Main Out (PGM)', 'Aux Out (retorno)']);
  assert.ok(CATALOG['pc-encoder'].roles.includes('encoder'));
  assert.deepEqual(CATALOG['pc-projecao'].roles, ['projection', 'slides']);
  assert.ok(CATALOG['tv-retorno'].roles.includes('return-tv'));
  assert.ok(CATALOG['tripe-mic'].roles.includes('mic-stand'));
  assert.ok(CATALOG['local-telao'].roles.includes('screen'));
  for (const id of ['local-tomada-palco', 'local-mesa-pa', 'local-telao']) assert.ok(CATALOG[id].fixed, `${id}: precisa continuar fixo`);
});

test('catálogo: conversores, capturas e distribuidores têm o role transparente para o motor', () => {
  const esperado = {
    converter: ['conv-hdmi-sdi', 'conv-sdi-hdmi', 'conversor-fibra-sdi', 'conversor-fibra-hdmi'],
    capture: ['cap-sdi', 'cap-hdmi', 'cap-usb', 'cap-hdmi-8', 'cap-sdi-8', 'cap-hdmi-2', 'cap-sdi-2'],
    distributor: ['dist-hdmi', 'da-sdi', 'dist-hdmi-8', 'dist-sdi-8', 'dist-hdmi-2', 'dist-sdi-16'],
  };
  for (const [r, ids] of Object.entries(esperado)) {
    assert.ok(ROLES[r], `${r}: documentado em roles.js`);
    for (const id of ids) assert.ok(CATALOG[id]?.roles.includes(r), `${id}: falta o role ${r}`);
    const comRole = EQUIPMENT.filter((e) => e.roles.includes(r)).map((e) => e.id).sort();
    assert.deepEqual(comRole, [...ids].sort(), `${r}: só os itens esperados`);
  }
});

test('portas: tipos novos têm cor única, custo e texto; controle não é programa', () => {
  const cores = Object.values(PORTS).map((p) => p.color.toLowerCase());
  assert.equal(new Set(cores).size, cores.length, 'duas portas com a mesma cor');
  for (const [k, p] of Object.entries(PORTS)) {
    assert.ok(p.label && p.cable && p.desc, `${k}: falta label, cabo ou texto`);
    assert.ok(Number.isFinite(p.cost) && p.cost >= 0, `${k}: custo inválido`);
  }
  for (const t of CONTROL) {
    assert.ok(PORTS[t], `${t}: tipo de controle sem porta`);
    assert.ok(!UTILITY.has(t), `${t}: controle não é utilitário`);
    assert.equal(carriesProgram(t), false, `${t}: controle não carrega programa`);
  }
  for (const t of UTILITY) assert.equal(carriesProgram(t), false);
  for (const t of ['sdi', 'hdmi', 'xlr', 'usb', 'rj45', 'rf', 'pcie', 'fiber', 'p10', 'speakon']) assert.equal(carriesProgram(t), true, `${t}: é programa`);
  // Fone leva áudio de monitoração, mas não é caminho de programa até a internet.
  assert.equal(carriesProgram('fone'), false, 'fone não é programa');
  assert.equal(carriesAudio('fone'), true, 'fone leva áudio');
  for (const t of PHYSICAL_CABLES) assert.ok(PORTS[t], `${t}: cabo sem tipo de porta`);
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

test('abstração: playback, PTZ e GC não têm porta de programa em rede', () => {
  for (const id of ['servidor-playback', 'gerador-caracteres']) {
    assert.ok(CATALOG[id].ports.every((p) => p.type !== 'rj45'), `${id}: RJ45 indevido para programa`);
  }
  // PTZ: o rj45 é só a ENTRADA de controle do joystick (contrato cameras-operadas); a imagem sai por SDI/HDMI.
  const ptzRede = CATALOG['cam-ptz'].ports.filter((p) => p.type === 'rj45');
  assert.deepEqual(ptzRede.map((p) => [p.id, p.dir]), [['in-rj45-ctrl', 'in']], 'cam-ptz: só a entrada rj45 de controle');
  for (const id of ['out-sdi-1', 'out-hdmi-1', 'in-ac-1']) assert.ok(CATALOG['cam-ptz'].ports.some((p) => p.id === id), `cam-ptz: porta antiga sumiu (${id})`);
  const ctrl = CATALOG['controlador-ptz'];
  assert.ok(ctrl.roles.includes('ptz-controller'), 'controlador-ptz: role ptz-controller');
  assert.ok(ctrl.ports.some((p) => p.id === 'out-rj45-ctrl' && p.dir === 'out' && p.type === 'rj45'), 'controlador-ptz: saída rj45 de controle');
  assert.ok(ctrl.ports.some((p) => p.type === 'ac' && p.req), 'controlador-ptz: precisa de energia');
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

// Idiomas (docs/contratos/i18n.md, Etapa 2): todo texto visível do catálogo, das portas e da taxonomia
// vem em { pt, en, es } preenchidos. IDs, roles, `cat` e `tier` são chaves internas e ficam de fora.
const TRES = ['pt', 'en', 'es'];
const textoCompleto = (v, onde) => {
  assert.ok(v && typeof v === 'object', `${onde}: precisa ser { pt, en, es } (veio ${JSON.stringify(v)})`);
  for (const c of TRES) assert.ok(typeof v[c] === 'string' && v[c].trim(), `${onde}: falta ${c}`);
  for (const c of Object.keys(v)) assert.ok(LANGS.some((l) => l.code === c), `${onde}: idioma fora de LANGS (${c})`);
  for (const c of TRES) assert.ok(!/r[ée]gie/i.test(v[c]), `${onde}: "régie" em ${c}`);
};

test('idiomas: catálogo, portas e taxonomia têm pt, en e es em todo texto visível', () => {
  let n = 0;
  const check = (v, onde) => { textoCompleto(v, onde); n++; };
  for (const e of EQUIPMENT) {
    check(e.name, `${e.id}.name`);
    check(e.desc, `${e.id}.desc`);
    check(e.subcategory, `${e.id}.subcategory`);
    if (e.capacity != null) check(e.capacity, `${e.id}.capacity`);
    for (const p of e.ports) check(p.label, `${e.id}/${p.id}.label`);
  }
  for (const [k, p] of Object.entries(PORTS)) for (const f of ['label', 'cable', 'desc']) check(p[f], `PORTS.${k}.${f}`);
  for (const d of DEPARTMENTS) {
    check(d.name, `${d.id}.name`);
    for (const c of d.categories) {
      check(c.name, `${d.id}/${c.id}.name`);
      for (const s of c.subcategories) check(s, `${d.id}/${c.id}.subcategories`);
    }
  }
  assert.ok(n > 1000, `poucos textos conferidos (${n}): o teste perdeu algum campo?`);
});

test('idiomas: textos do catálogo viram pt dentro de strings (mensagens do motor) e a busca acha pelo pt e pelo en', () => {
  const cam = CATALOG['cam-fixa'];
  assert.equal(`${cam.name}`, 'Câmera de lente fixa');
  assert.equal(String(PORTS.rj45.label), 'Rede');
  assert.equal(`${CATALOG['mesa-som'].ports.find((p) => p.id === 'out-xlr-2').label}`, 'Aux Out (retorno)');
  assert.equal(tx(CATALOG['switcher'].name, 'en'), 'Switcher 4× HDMI');
  assert.equal(tx(CATALOG['cap-sdi'].ports.find((p) => p.id === 'in-sdi-3').label, 'es'), 'SDI 3');
  assert.equal(tx(CATALOG['mesa-som'].ports.find((p) => p.id === 'in-ac-1').label, 'en'), 'Power');
  assert.equal(tx(CATALOG['cam-fixa'].capacity, 'en'), '0 inputs · 2 outputs');
  // toString não vaza para JSON nem para as chaves do objeto.
  assert.deepEqual(Object.keys(cam.name).sort(), ['en', 'es', 'pt']);
  assert.ok(!JSON.stringify(cam.name).includes('toString'));
  for (const e of EQUIPMENT) {
    for (const c of TRES) assert.ok(e.tags.includes(e.name[c]), `${e.id}: tags sem o nome em ${c} (busca)`);
  }
});
