// Testes da infraestrutura de idiomas (issue #10).
// Cobrem API pública, fallback, persistência, localização de conteúdo e paridade pt/en/es.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  SUPPORTED,
  DEFAULT_LANGUAGE,
  STORAGE_KEY,
  detectLanguage,
  normalizeLanguage,
  loadLanguage,
  saveLanguage,
  t,
  translator,
  localizeEquipment,
  localizePhase,
  localizeError,
  applyDocumentLanguage
} from '../src/i18n/index.js';
import pt from '../src/i18n/pt.js';
import en from '../src/i18n/en.js';
import es from '../src/i18n/es.js';
import { CATALOG, CATEGORIES } from '../src/data/equipment.js';
import { PORTS } from '../src/data/ports.js';
import { BRIEFINGS } from '../src/data/briefings.js';

const DICTS = { pt, en, es };
const ENGINE_ERRORS = ['wrong_type', 'busy', 'missing_power', 'no_signal', 'phantom_required', 'poe_required'];
const NAV_KEYS = ['phases', 'career', 'catalog', 'academy', 'sos', 'sandbox', 'encyclopedia', 'account'];
const ACTION_KEYS = ['start', 'back', 'test', 'mount', 'organize', 'operation', 'close'];
const CATEGORY_KEYS = ['video', 'computers', 'audio', 'network', 'power', 'support', 'lighting', 'local'];
const ICONIC_EQUIPMENT = [
  'cam-fixa',
  'switcher',
  'notebook',
  'mesa-som',
  'mic-fio',
  'caixa-ativa',
  'local-internet',
  'nobreak',
  'cam-ptz',
  'stagebox-analogico',
  'ifb-tx',
  'tally-controller'
];

function memoryStorage(entries = {}) {
  const data = new Map(Object.entries(entries));
  return {
    getItem(key) {
      return data.has(key) ? data.get(key) : null;
    },
    setItem(key, value) {
      data.set(key, String(value));
    }
  };
}

// Percorre objetos e arrays e guarda o caminho de cada folha textual.
// Também falha em objeto/array vazio e em folha não textual ou vazia.
function flattenKeys(value, path = '', out = new Map()) {
  if (Array.isArray(value)) {
    assert.ok(value.length > 0, `${path}: array vazio`);
    value.forEach((item, index) => flattenKeys(item, `${path}[${index}]`, out));
  } else if (value && typeof value === 'object') {
    const keys = Object.keys(value);
    assert.ok(keys.length > 0, `${path}: objeto vazio`);
    for (const key of keys) flattenKeys(value[key], path ? `${path}.${key}` : key, out);
  } else {
    assert.equal(typeof value, 'string', `${path}: folha precisa ser texto`);
    assert.ok(value.trim().length > 0, `${path}: texto vazio`);
    out.set(path, value);
  }
  return out;
}

test('SUPPORTED: português, inglês e espanhol; padrão inglês', () => {
  assert.deepEqual(SUPPORTED, ['pt', 'en', 'es']);
  assert.equal(DEFAULT_LANGUAGE, 'en');
  assert.equal(typeof STORAGE_KEY, 'string');
  assert.ok(STORAGE_KEY.length > 0);
});

test('detectLanguage: tags pt/es/en e fallback inglês', () => {
  const cases = [
    ['pt-BR', 'pt'],
    ['pt-PT', 'pt'],
    ['pt', 'pt'],
    ['PT_br', 'pt'],
    ['es-ES', 'es'],
    ['es-419', 'es'],
    ['es', 'es'],
    ['en-US', 'en'],
    ['en-GB', 'en'],
    ['en', 'en'],
    ['fr-FR', 'en'],
    ['de', 'en'],
    ['', 'en'],
    [null, 'en'],
    [undefined, 'en']
  ];
  for (const [input, expected] of cases) {
    assert.equal(detectLanguage(input), expected, `detectLanguage(${String(input)})`);
  }
  assert.equal(detectLanguage(['fr-FR', 'es-MX']), 'es');
  assert.equal(detectLanguage(['fr-FR', 'de-DE']), 'en');
});

test('normalizeLanguage: reduz para a base suportada e protege desconhecidos', () => {
  assert.equal(normalizeLanguage('pt-BR'), 'pt');
  assert.equal(normalizeLanguage('PT_br'), 'pt');
  assert.equal(normalizeLanguage('es_419'), 'es');
  assert.equal(normalizeLanguage('en-US'), 'en');
  assert.equal(normalizeLanguage('fr-FR'), 'en');
  assert.equal(normalizeLanguage(''), 'en');
  assert.equal(normalizeLanguage(null), 'en');
});

test('persistência: save/load com storage mínimo e tolerância a falhas', () => {
  const storage = memoryStorage();
  assert.equal(loadLanguage(storage), null);

  assert.equal(saveLanguage(storage, 'pt-BR'), 'pt');
  assert.equal(storage.getItem(STORAGE_KEY), 'pt');
  assert.equal(loadLanguage(storage), 'pt');

  assert.equal(saveLanguage(storage, 'desconhecido'), 'en');
  assert.equal(loadLanguage(storage), 'en');

  assert.equal(loadLanguage(memoryStorage({ [STORAGE_KEY]: 'fr-FR' })), null);
  assert.equal(loadLanguage(memoryStorage({ [STORAGE_KEY]: 'ES_419' })), 'es');

  const broken = {
    getItem() { throw new Error('storage bloqueado'); },
    setItem() { throw new Error('storage bloqueado'); }
  };
  assert.equal(loadLanguage(broken), null);
  assert.equal(saveLanguage(broken, 'es'), 'es');
  assert.equal(loadLanguage(null), null);
  assert.doesNotThrow(() => saveLanguage(null, 'pt'));
  assert.equal(loadLanguage({}), null);
  assert.doesNotThrow(() => saveLanguage({}, 'pt'));
});

test('troca de idioma: translator segue a preferência salva', () => {
  const storage = memoryStorage();
  saveLanguage(storage, 'pt');
  let translate = translator(loadLanguage(storage) ?? 'en');
  assert.equal(translate('ui.actions.test'), 'Testar');
  assert.equal(translate('ui.nav.catalog'), 'Catálogo');

  saveLanguage(storage, 'es');
  translate = translator(loadLanguage(storage) ?? 'en');
  assert.equal(translate('ui.actions.test'), 'Probar');
  assert.equal(translate('ui.nav.catalog'), 'Catálogo');
  assert.equal(translate.lang, 'es');

  assert.equal(translator('fr-FR')('ui.nav.catalog'), en.ui.nav.catalog);
});

test('t: tradução, fallback idioma -> inglês -> chave e interpolação', () => {
  assert.equal(t('pt', 'ui.nav.phases'), 'Fases');
  assert.equal(t('pt-BR', 'ui.actions.close'), 'Fechar');
  assert.equal(t('es', 'ui.nav.encyclopedia'), 'Enciclopedia');
  assert.equal(t('en', 'ui.nav.catalog'), 'Catalog');

  // Idioma não suportado cai no inglês, não na chave.
  assert.equal(t('fr-FR', 'ui.nav.catalog'), en.ui.nav.catalog);
  // Chave inexistente em todos os dicionários devolve a própria chave.
  assert.equal(t('en', 'nao.existe.em.ninguem'), 'nao.existe.em.ninguem');

  assert.equal(
    t('en', 'errors.wrong_type', { from: 'HDMI', to: 'SDI' }),
    'Does not fit: HDMI does not connect to SDI.'
  );
  assert.match(t('es', 'ui.status.missingPort', { port: 3 }), /3/);
  assert.match(t('en', 'errors.wrong_type', {}), /\{from\}/);
  assert.equal(t('en', 'ui.meta.title', { ignorado: 'x' }), en.ui.meta.title);
});

test('localizeEquipment: traduz icônicos e preserva id, portas, preço e roles', () => {
  const original = CATALOG['cam-fixa'];
  const snapshot = JSON.parse(JSON.stringify(original));
  const localized = localizeEquipment('en', original);

  assert.notStrictEqual(localized, original);
  assert.equal(localized.id, original.id);
  assert.equal(localized.name, en.equipment['cam-fixa'].name);
  assert.equal(localized.desc, en.equipment['cam-fixa'].desc);
  assert.equal(localized.cat, 'Video');
  assert.equal(localized.price, original.price);
  assert.deepEqual(localized.roles, original.roles);
  assert.deepEqual(localized.ports, original.ports);
  assert.deepEqual(original, snapshot, 'o equipamento original não pode ser mutado');

  for (const id of ICONIC_EQUIPMENT) {
    for (const lang of SUPPORTED) {
      const item = localizeEquipment(lang, CATALOG[id]);
      assert.ok(item.name && item.name.trim(), `${lang}/${id}: nome vazio`);
      assert.ok(item.desc && item.desc.trim(), `${lang}/${id}: descrição vazia`);
      assert.ok(item.cat && item.cat.trim(), `${lang}/${id}: categoria vazia`);
      assert.equal(item.id, id);
      assert.equal(item.price, CATALOG[id].price);
      assert.deepEqual(item.ports, CATALOG[id].ports);
      assert.deepEqual(item.roles, CATALOG[id].roles);
    }
  }
});

test('localizeEquipment: equipamento sem dicionário mantém o texto original em PT', () => {
  // Id sintético fora dos mapaspara provar o fallback PT.
  const original = { id: 'fora-do-mapa', name: 'Aparelho de teste', desc: 'Texto em português', cat: 'Vídeo', price: 1, roles: [], ports: [] };
  const localized = localizeEquipment('en', original);

  assert.notStrictEqual(localized, original);
  assert.equal(localized.name, original.name);
  assert.equal(localized.desc, original.desc);
  assert.equal(localized.cat, original.cat, 'fallback sem tradução também mantém a categoria em PT');
  assert.equal(localized.id, original.id);
  assert.equal(localized.price, original.price);
  assert.deepEqual(localized.roles, original.roles);
  assert.deepEqual(localized.ports, original.ports);
});

test('localizePhase: F1 traduz conteúdo e preserva id/requisitos', () => {
  const f1 = BRIEFINGS.find((phase) => phase.id === 'f1-forum');
  assert.ok(f1, 'fase f1-forum precisa existir');
  const localized = localizePhase('en', f1);

  assert.notStrictEqual(localized, f1);
  assert.equal(localized.id, f1.id);
  assert.deepEqual(localized.requirements.map((r) => r.id), f1.requirements.map((r) => r.id));
  assert.deepEqual(localized.requirements.map((r) => r.check), f1.requirements.map((r) => r.check));
  assert.notEqual(localized.requirements[0].label, f1.requirements[0].label);
  assert.deepEqual(f1.requirements, JSON.parse(JSON.stringify(f1.requirements)), 'o original não pode ser mutado');
  assert.equal(localized.title, en.phases['f1-forum'].title);
  assert.equal(localized.summary, en.phases['f1-forum'].summary);
  assert.equal(localized.client, en.phases['f1-forum'].client);
  assert.equal(localized.chapter, 'Fundamentals');
  assert.deepEqual(localized.notes, en.phases['f1-forum'].notes);
  assert.deepEqual(localized.rundown, en.phases['f1-forum'].rundown);
  assert.equal(localized.notes.length, f1.notes.length);
  assert.equal(localized.rundown.length, f1.rundown.length);
  assert.notStrictEqual(localized.notes, f1.notes);
  assert.notStrictEqual(localized.rundown[0], f1.rundown[0]);
  assert.equal(f1.title, 'Fase 1 · Fórum com palestra', 'a fase original não pode ser mutada');

  const spanish = localizePhase('es', f1);
  assert.equal(spanish.title, 'Fase 1 · Foro con charla');
  assert.equal(spanish.chapter, 'Fundamentos');
  assert.deepEqual(spanish.rundown.map((row) => row[0]), f1.rundown.map((row) => row[0]));
});

test('localizePhase: fase sem tradução mantém PT inteiro e requisitos', () => {
  // F2 agora tem tradução (cobertura das 60 fases em tests/i18n-phases.test.mjs).
  // Este teste usa uma fase sintética fora do mapa para provar o fallback PT.
  const f2 = {
    id: 'fora-do-mapa',
    title: 'Fase 2 · Podcast com 2 câmeras',
    summary: 'Gravação e live de 1h30 num estúdio pequeno.',
    client: 'Canal de entrevistas',
    chapter: 'Pequenas produções',
    notes: ['Nota em português.'],
    rundown: [['00:00', 'Abertura', 'Cartela em português.']],
    requirements: [{ id: 'r1', check: { type: 'allActive' } }]
  };
  const localized = localizePhase('es', f2);

  assert.notStrictEqual(localized, f2);
  assert.equal(localized.id, f2.id);
  assert.strictEqual(localized.requirements, f2.requirements);
  assert.equal(localized.title, f2.title);
  assert.equal(localized.summary, f2.summary);
  assert.equal(localized.client, f2.client);
  assert.equal(localized.chapter, f2.chapter);
  assert.deepEqual(localized.notes, f2.notes);
  assert.deepEqual(localized.rundown, f2.rundown);
  assert.notStrictEqual(localized.notes, f2.notes);
  assert.notStrictEqual(localized.rundown[0], f2.rundown[0]);
  assert.equal(f2.title, 'Fase 2 · Podcast com 2 câmeras');
});

test('localizeError: erros do motor traduzidos nos três idiomas', () => {
  for (const lang of SUPPORTED) {
    for (const code of ENGINE_ERRORS) {
      const vars = code === 'wrong_type' ? { from: 'HDMI', to: 'SDI' } : {};
      const message = localizeError(lang, code, vars);
      assert.ok(message && message.trim(), `${lang}/${code}: mensagem vazia`);
      assert.ok(!message.startsWith('errors.'), `${lang}/${code}: caiu na chave crua`);
      assert.ok(!message.includes('{'), `${lang}/${code}: placeholder não interpolado`);
    }
  }

  assert.equal(
    localizeError('pt', 'wrong_type', { from: 'HDMI', to: 'SDI' }),
    'Não encaixa: HDMI não liga em SDI.'
  );
  assert.equal(
    localizeError('es', 'wrong_type', { from: 'HDMI', to: 'SDI' }),
    'No encaja: HDMI no se conecta con SDI.'
  );
  assert.notEqual(localizeError('pt', 'busy'), localizeError('en', 'busy'));

  const unknown = localizeError('pt', 'porta_solida');
  assert.match(unknown, /porta_solida/);
  assert.ok(!unknown.startsWith('errors.'));
});

test('applyDocumentLanguage: define lang, título e meta description', () => {
  const meta = { name: 'description', content: '' };
  const doc = {
    documentElement: { lang: '' },
    title: '',
    querySelector(selector) {
      assert.equal(selector, 'meta[name="description"]');
      return meta;
    }
  };

  assert.equal(applyDocumentLanguage('pt-BR', doc), 'pt');
  assert.equal(doc.documentElement.lang, 'pt-BR');
  assert.equal(doc.title, pt.ui.meta.title);
  assert.equal(meta.content, pt.ui.meta.description);
});

test('applyDocumentLanguage: cria meta description quando o documento não tem uma', () => {
  const appended = [];
  const doc = {
    documentElement: {},
    head: { appendChild(element) { appended.push(element); } },
    createElement(tagName) { return { tagName }; },
    querySelector() { return null; }
  };

  assert.equal(applyDocumentLanguage('es', doc), 'es');
  assert.equal(doc.documentElement.lang, 'es');
  assert.equal(doc.title, es.ui.meta.title);
  assert.equal(appended.length, 1);
  assert.equal(appended[0].tagName, 'meta');
  assert.equal(appended[0].name, 'description');
  assert.equal(appended[0].content, es.ui.meta.description);
});

test('applyDocumentLanguage: documento mínimo ou hostil não quebra', () => {
  assert.equal(applyDocumentLanguage('en', {}), 'en');
  assert.equal(applyDocumentLanguage('en', { documentElement: null }), 'en');
  assert.equal(applyDocumentLanguage('en', null), 'en');
  assert.doesNotThrow(() => applyDocumentLanguage('pt', {
    documentElement: {},
    querySelector() { throw new Error('sem DOM real'); }
  }));
});

test('paridade: pt/en/es têm exatamente as mesmas chaves e nenhum valor vazio', () => {
  const ptKeys = [...flattenKeys(pt).keys()].sort();
  const enKeys = [...flattenKeys(en).keys()].sort();
  const esKeys = [...flattenKeys(es).keys()].sort();

  assert.ok(ptKeys.length > 0);
  assert.deepEqual(enKeys, ptKeys, 'en diverge do dicionário base');
  assert.deepEqual(esKeys, ptKeys, 'es diverge do dicionário base');
});

test('cobertura: namespaces, no mínimo 24 portas, categorias, navegação, botões e erros', () => {
  const portKeys = Object.keys(PORTS).sort();
  assert.ok(portKeys.length >= 24, `esperado ao menos 24 tipos de porta, veio ${portKeys.length}`);

  for (const [lang, dict] of Object.entries(DICTS)) {
    for (const namespace of ['ui', 'ports', 'equipment', 'errors', 'categories']) {
      assert.ok(dict[namespace] && typeof dict[namespace] === 'object', `${lang}: namespace ${namespace}`);
    }

    assert.deepEqual(Object.keys(dict.ports).sort(), portKeys, `${lang}: portas divergem de ports.js`);
    for (const type of portKeys) {
      assert.ok(dict.ports[type].label && dict.ports[type].desc, `${lang}/${type}: texto de porta`);
    }

    assert.deepEqual(Object.keys(dict.categories).sort(), [...CATEGORY_KEYS].sort(), `${lang}: categorias`);
    for (const key of NAV_KEYS) assert.ok(dict.ui.nav[key], `${lang}: nav.${key}`);
    for (const key of ACTION_KEYS) assert.ok(dict.ui.actions[key], `${lang}: actions.${key}`);
    for (const code of ENGINE_ERRORS) assert.ok(dict.errors[code], `${lang}: errors.${code}`);
    assert.ok(dict.errors.unknown, `${lang}: errors.unknown`);

    assert.ok(Object.keys(dict.equipment).length >= 12, `${lang}: menos de 12 equipamentos`);
    for (const id of ICONIC_EQUIPMENT) {
      assert.ok(dict.equipment[id], `${lang}: equipamento icônico ${id}`);
      assert.ok(dict.equipment[id].name && dict.equipment[id].desc, `${lang}/${id}: nome/descrição`);
    }

    const f1 = dict.phases['f1-forum'];
    assert.equal(f1.notes.length, 3, `${lang}: notas da F1`);
    assert.equal(f1.rundown.length, 6, `${lang}: rundown da F1`);
    for (const row of f1.rundown) assert.equal(row.length, 3, `${lang}: linha do rundown`);
  }

  // As categorias reais do catálogo (mais 'Local') precisam ter tradução.
  for (const category of [...CATEGORIES, 'Local']) {
    const localized = localizeEquipment('en', {
      id: 'cam-fixa',
      name: 'x',
      desc: 'y',
      cat: category
    });
    assert.ok(localized.cat && localized.cat !== category, `categoria sem tradução: ${category}`);
  }
});
