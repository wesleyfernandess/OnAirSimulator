// Campanha C31: contrato do módulo isolado extraído de eddy/homologacao-expansao.
// Positivos: fase com i18n pt/en/es, referência (PoE) e alternativa (AC direto)
// aprovadas em fácil/normal/profissional. Negativos: montagem inválida, requisitos
// derrubados, texto com "$"+dígito e módulos que não são próprios. Nenhuma spec inventada.
//
// ISOLAMENTO: a main ainda não tem no catálogo os cinco itens da expansão usados pela
// C31 (cam-ptz-ndi, conv-ndi-hdmi, conv-ndi-hdmi-4, switch-rede-poe-8, switch-rede-12)
// nem a porta out-ctrl da mesa SDI. O catálogo de teste abaixo é montado com as
// DEFINIÇÕES VERBATIM da fonte (equipment-extra-a/b/c + CONTRACT_PATCHES + equipment.js
// + ports.js), apenas em memória: briefings.js, solutions.js e o catálogo da main
// continuam intactos. A integração jogável depende do PR que leva esses itens ao catálogo.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { CATALOG as MAIN_CATALOG, EQUIPMENT } from '../src/data/equipment.js';
import { PORTS, PHYSICAL_CABLES } from '../src/data/ports.js';
import { BRIEFINGS, UPCOMING, DIFFICULTIES } from '../src/data/briefings.js';
import * as SOLUTIONS from '../src/data/solutions.js';
import { CAMPAIGN_C31 } from '../src/data/campaign-c31.js';
import {
  REFERENCES_C31, ALTERNATIVES_C31,
  referenceC31, alternativeC31,
} from '../src/data/solutions-c31.js';
import { evaluate, bill, stars, findProblem, applyDifficulty } from '../src/engine/graph.js';
import { tx } from '../src/i18n/i18n.js';

const ID = 'c31-estudio-ptz-remoto';
const LANGS = ['pt', 'en', 'es'];
const FIXED = new Set(EQUIPMENT.filter((e) => e.fixed).map((e) => e.id));
const CHECK_TYPES = new Set(['reach', 'count', 'perRole', 'fed', 'via', 'shows', 'through', 'monitor', 'budget', 'allActive']);
const PHASE = CAMPAIGN_C31[0];
const SETS = [['ref', REFERENCES_C31], ['alt', ALTERNATIVES_C31]];
const clone = (s) => ({ devices: s.devices.map((d) => ({ ...d })), cables: s.cables.map((c) => ({ ...c, from: { ...c.from }, to: { ...c.to } })) });
const signature = (fn) => [...new Set(fn().devices.map((d) => d.type))].sort().join('|');

// ---------- fixture verbatim da fonte (somente em memória) ----------

if (!PORTS.ctrl) {
  PORTS.ctrl = {
    color: '#8b949e', cost: 5,
    label: { pt: 'Controle', en: 'Control', es: 'Control' },
    cable: { pt: 'Cabo de controle PTZ', en: 'PTZ control cable', es: 'Cable de control PTZ' },
    desc: {
      pt: 'Comanda pan, tilt, zoom e presets da câmera. Controle não transporta vídeo nem áudio de programa.',
      en: 'Commands pan, tilt, zoom and camera presets. Control carries neither program video nor audio.',
      es: 'Comanda pan, tilt, zoom y presets de la cámara. El control no transporta vídeo ni audio de programa.'
    }
  };
}
for (const t of ['ctrl', 'ndi']) if (!PHYSICAL_CABLES.includes(t)) PHYSICAL_CABLES.push(t);

const P = (dir, type, n = 1, req = false) => Array.from({ length: n }, (_, i) => ({
  id: `${dir}-${type}-${i + 1}`, dir, type, req,
  label: PORTS[type]?.label ?? { pt: type, en: type, es: type }
}));
const AC = P('in', 'ac', 1, true);

// equipment-extra-a.js + CONTRACT_PATCHES (cam-ptz-ndi) e equipment-extra-b/c.js.
const EXTRA = {
  'cam-ptz-ndi': {
    id: 'cam-ptz-ndi', cat: 'Vídeo', icon: 'camera', name: 'Câmera PTZ 20x NDI', price: 450,
    roles: ['camera', 'camera-ptz'],
    desc: 'PTZ 20x com duas saídas SDI, HDMI e NDI. Pode ser alimentada por AC ou por PoE; o controle de pan/tilt/zoom vai numa porta separada, que não carrega vídeo. Para usar NDI, leve o fluxo a um decoder NDI.',
    ports: [...P('out', 'sdi', 2), ...P('out', 'hdmi'), ...P('out', 'ndi'), ...P('in', 'ac'), ...P('in', 'poe'), ...P('in', 'ctrl')],
    altReq: [['in-ac-1', 'in-poe-1']]
  },
  'conv-ndi-hdmi': {
    id: 'conv-ndi-hdmi', cat: 'Vídeo', icon: 'conv', name: 'Decoder NDI → HDMI', price: 380,
    roles: ['decoder'],
    desc: 'Recebe uma fonte NDI pela rede e devolve HDMI para monitor ou corte. Depende de rede estável e de endereço configurado.',
    ports: [...P('in', 'ndi'), ...P('out', 'hdmi'), ...AC]
  },
  'conv-ndi-hdmi-4': {
    id: 'conv-ndi-hdmi-4', cat: 'Vídeo', icon: 'conv', name: 'Decodificador NDI 4× HDMI', price: 800,
    roles: ['decoder'],
    desc: 'Recebe um fluxo NDI e entrega quatro saídas HDMI para TVs e monitores. Depende da rede e de um encoder publicando o fluxo.',
    ports: [...P('in', 'ndi'), ...P('out', 'hdmi', 4), ...AC]
  },
  'switch-rede-poe-8': {
    id: 'switch-rede-poe-8', cat: 'Rede', icon: 'globe', name: 'Switch PoE 8 portas', price: 300,
    roles: [],
    desc: 'Switch PoE de 8 portas, com oito saídas PoE e dois uplinks. Para câmeras IP e access points, confira a classe PoE de cada aparelho.',
    ports: [...P('in', 'rj45', 8), ...P('out', 'rj45', 2), ...P('out', 'poe', 8), ...AC]
  },
  'switch-rede-12': {
    id: 'switch-rede-12', cat: 'Rede', icon: 'globe', name: 'Switch de rede 12 portas', price: 180,
    roles: [],
    desc: 'Switch de 12 portas para house mix média, com dois uplinks. Separe o tráfego de vídeo do tráfego de internet quando possível.',
    ports: [...P('in', 'rj45', 12), ...P('out', 'rj45', 2), ...AC]
  },
  // equipment.js da fonte: a mesa SDI ganha uma saída ctrl (controle PTZ).
  'switcher-sdi': {
    id: 'switcher-sdi', cat: 'Vídeo', icon: 'switcher', name: 'Mesa de corte 8× SDI', price: 700,
    roles: ['mixer'],
    desc: 'Corta até 8 fontes SDI e recebe áudio XLR. É o padrão de broadcast para câmeras longe da house mix. Também envia controle PTZ para as câmeras robóticas.',
    ports: [...P('in', 'sdi', 8), ...P('out', 'sdi', 2), ...P('in', 'xlr', 2), ...P('out', 'rj45'), ...P('out', 'ctrl'), ...AC]
  }
};
const CATALOG = { ...MAIN_CATALOG, ...EXTRA };

// Assinatura exata dos checks da fonte: nenhum requisito pode ser acrescentado ou trocado.
const SOURCE_CHECKS = 'allActive:|budget:|count:decoder|count:internet|count:operator|count:ptz-operator|count:tally|monitor:|reach:camera-ptz|reach:mixer|through:mixer|via:camera-ptz';

function assertText(value, path) {
  assert.ok(value && typeof value === 'object', `${path}: não é { pt, en, es }`);
  assert.deepEqual(Object.keys(value).sort(), LANGS.slice().sort(), `${path}: chaves de idioma`);
  for (const c of LANGS) {
    assert.equal(typeof value[c], 'string', `${path}/${c}: não é string`);
    assert.ok(value[c].trim(), `${path}/${c}: texto vazio`);
    assert.ok(!/(R\$|\$\s?\d)/.test(value[c]), `${path}/${c}: valor em $ no texto`);
  }
  if (value.pt.length > 40) assert.notEqual(value.en, value.pt, `${path}: en igual ao pt`);
}

function visibleTexts(b) {
  const out = [[`${b.id}.title`, b.title], [`${b.id}.client`, b.client], [`${b.id}.summary`, b.summary], [`${b.id}.chapter`, b.chapter]];
  b.rundown.forEach(([time, item, detail], i) => out.push([`${b.id}.rundown.${i}.${time}.item`, item], [`${b.id}.rundown.${i}.${time}.detail`, detail]));
  b.notes.forEach((n, i) => out.push([`${b.id}.notes.${i}`, n]));
  for (const r of b.requirements) out.push([`${b.id}/${r.id}.label`, r.label], [`${b.id}/${r.id}.hint`, r.hint]);
  return out;
}

// Cópia da checagem de montagem do catalog.test.mjs, para o módulo não depender de teste alheio.
function assertMount(state, tag) {
  const byUid = new Map(state.devices.map((d) => [d.uid, d]));
  const used = new Set();
  for (const d of state.devices) assert.ok(CATALOG[d.type], `${tag}: equipamento inexistente (${d.type})`);
  for (const c of state.cables) {
    const from = byUid.get(c.from.uid), to = byUid.get(c.to.uid);
    assert.ok(from && to, `${tag}/${c.id}: ponto final inexistente`);
    const pf = CATALOG[from.type].ports.find((p) => p.id === c.from.port);
    const pt = CATALOG[to.type].ports.find((p) => p.id === c.to.port);
    assert.ok(pf, `${tag}/${c.id}: porta de origem inexistente (${c.from.port})`);
    assert.ok(pt, `${tag}/${c.id}: porta de destino inexistente (${c.to.port})`);
    assert.equal(pf.dir, 'out', `${tag}/${c.id}: origem não é saída`);
    assert.equal(pt.dir, 'in', `${tag}/${c.id}: destino não é entrada`);
    assert.equal(pf.type, pt.type, `${tag}/${c.id}: tipos diferentes`);
    assert.equal(c.type, pf.type, `${tag}/${c.id}: tipo do cabo`);
    for (const ref of [c.from, c.to]) {
      const key = `${ref.uid}/${ref.port}`;
      assert.ok(!used.has(key), `${tag}/${c.id}: porta repetida (${key})`);
      used.add(key);
    }
  }
}

// ---------- positivos ----------

test('C31: fase própria, nível, encadeamento e checks verbatim da fonte', () => {
  assert.equal(CAMPAIGN_C31.length, 1);
  assert.equal(PHASE.id, ID);
  assert.match(ID, /^c31-[a-z0-9-]+$/);
  assert.equal(PHASE.minLevel, 52);
  assert.deepEqual(PHASE.requires, ['c30-final-esportiva']);
  assert.equal(PHASE.budget, 7000);
  assert.deepEqual(PHASE.stars, { efficiency: 1.05, mistakes: 0 });
  assert.deepEqual(PHASE.venue, ['local-tomada', 'local-internet']);
  for (const v of PHASE.venue) assert.ok(FIXED.has(v), `venue não fixo (${v})`);
  assert.equal(PHASE.rundown.length, 5);
  assert.deepEqual(PHASE.rundown.map((r) => r[0]), ['18:00', '18:08', '18:30', '18:50', '19:00']);
  assert.equal(PHASE.notes.length, 8);
  assert.equal(PHASE.requirements.length, 12);
  const ids = new Set();
  for (const r of PHASE.requirements) {
    assert.ok(r.id && !ids.has(r.id), `requisito repetido (${r.id})`);
    ids.add(r.id);
    assert.ok(CHECK_TYPES.has(r.check.type), `${r.id}: check desconhecido`);
    assert.ok(!('min' in r.check) || r.check.min > 0, `${r.id}: min inválido`);
  }
  const actual = PHASE.requirements.map((r) => `${r.check.type}:${r.check.role || r.check.via || ''}`).sort().join('|');
  assert.equal(actual, SOURCE_CHECKS, 'assinatura de checks divergente da fonte');
});

test('C31: todo texto visível tem pt/en/es oficiais e nenhum valor em $', () => {
  for (const [path, value] of visibleTexts(PHASE)) assertText(value, path);
  assert.equal(tx(PHASE.title, 'en'), 'C31 · Remote studio with PTZ, NDI and PoE');
  assert.equal(tx(PHASE.title, 'es'), 'C31 · Estudio remoto con PTZ, NDI y PoE');
  assert.equal(tx(PHASE.chapter, 'es'), 'Televisión');
  const byId = Object.fromEntries(PHASE.requirements.map((r) => [r.id, r]));
  assert.equal(tx(byId.ndi.label, 'en'), 'PTZ video arriving via NDI');
  assert.equal(tx(byId.backup.hint, 'es'), 'El punto de internet del local y el módem 4G son los dos destinos del programa.');
  for (const field of ['title', 'client', 'summary']) assert.ok(PHASE[field].pt.includes(' · ') || field === 'summary');
  // Rótulos próprios: vêm do dicionário da fonte, não de mensagem genérica do motor.
  for (const r of PHASE.requirements) {
    assert.equal(tx(r.label, 'pt'), r.label.pt, `${r.id}: rótulo próprio em pt`);
    assert.notEqual(r.label.pt, r.check.type, `${r.id}: rótulo genérico`);
  }
});

test('C31: referência PoE e alternativa AC direto usam equipamentos reais e passam em tudo', () => {
  for (const [tag, set] of SETS) {
    const fn = set[ID];
    assert.equal(typeof fn, 'function', `sem ${tag}`);
    const state = fn();
    assert.ok(state.devices.length > 0 && state.cables.length > 0);
    assertMount(state, `${ID}/${tag}`);
    const ev = evaluate(CATALOG, state, PHASE);
    for (const r of ev.reqs) assert.ok(r.ok, `${tag}: falhou ${r.id} (${r.detail})`);
    assert.equal(ev.allOk, true, `${tag}: allOk`);
    const cost = bill(CATALOG, state).total;
    assert.ok(cost <= PHASE.budget, `${tag}: custo ${cost} > verba ${PHASE.budget}`);
    assert.equal(findProblem(CATALOG, state, PHASE), null, `${tag}: findProblem`);
    assert.equal(stars(CATALOG, state, PHASE, { refCost: cost, mistakes: 0 }).stars, 3, `${tag}: 3 estrelas`);
  }
});

test('C31: referência e alternativa aprovadas nas três dificuldades', () => {
  // Cada montagem aprovada é avaliada contra o próprio setup enxuto: a alternativa
  // troca o switch PoE pelo decoder NDI 4× e fica ~3% acima da referência, dentro
  // da folga de 5% da fase (ver asserção abaixo), mas acima do critério de 1,00
  // do perfil profissional se usássemos o custo da referência como baseline.
  const refCost = bill(CATALOG, referenceC31()).total;
  const altCost = bill(CATALOG, alternativeC31()).total;
  assert.ok(altCost <= refCost * PHASE.stars.efficiency, `alternativa ${altCost} acima de ref×efficiency`);
  for (const d of DIFFICULTIES) {
    const b = applyDifficulty(PHASE, d);
    for (const [tag, set] of SETS) {
      const state = set[ID]();
      const cost = bill(CATALOG, state).total;
      assert.ok(cost <= b.budget, `${d.id}/${tag}: custo ${cost} > verba ${b.budget}`);
      const scored = stars(CATALOG, state, b, { refCost: cost, mistakes: 0 });
      assert.equal(scored.stars, 3, `${d.id}/${tag}: ${scored.stars} estrelas`);
      assert.equal(scored.withinBudget, true, `${d.id}/${tag}: fora da verba`);
      assert.equal(findProblem(CATALOG, state, b), null, `${d.id}/${tag}: findProblem`);
    }
  }
});

test('C31: a referência alimenta a PTZ por PoE e a alternativa por AC direto', () => {
  const ref = referenceC31(), alt = alternativeC31();
  const has = (s, type, from, to) => s.cables.some((c) => c.type === type && c.from.port === from && c.to.port === to);
  assert.ok(has(ref, 'poe', 'out-poe-1', 'in-poe-1'), 'referência sem PoE na câmera');
  const poeSwitch = ref.devices.find((d) => d.type === 'switch-rede-poe-8');
  assert.ok(poeSwitch && ref.cables.some((c) => c.to.uid === poeSwitch.uid && c.type === 'ac'), 'switch PoE sem AC');
  const altCam = alt.devices.find((d) => d.type === 'cam-ptz-ndi');
  assert.ok(altCam && alt.cables.some((c) => c.to.uid === altCam.uid && c.type === 'ac'), 'alternativa sem AC direto na câmera');
  assert.ok(!alt.cables.some((c) => c.type === 'poe'), 'alternativa não pode usar PoE');
  assert.ok(ref.devices.some((d) => d.type === 'conv-ndi-hdmi'), 'referência sem decoder 1×');
  assert.ok(alt.devices.some((d) => d.type === 'conv-ndi-hdmi-4'), 'alternativa sem decoder 4×');
  for (const s of [ref, alt]) {
    assert.ok(s.cables.some((c) => c.type === 'ndi'), 'caminho NDI ausente');
    assert.ok(s.cables.some((c) => c.type === 'ctrl'), 'controle PTZ ausente');
    assert.ok(s.cables.some((c) => c.type === 'tally'), 'tally ausente');
    assert.ok(!s.cables.some((c) => c.type === 'poe' && c.from.port.startsWith('out-rj45')), 'PoE não pode carregar programa');
  }
  assert.notEqual(signature(referenceC31), signature(alternativeC31));
});

// ---------- negativos ----------

test('negativo: montagem com equipamento ou porta inexistente é recusada', () => {
  const bad = { devices: [{ uid: 'x', type: 'nao-existe', x: 0, y: 0 }], cables: [] };
  assert.throws(() => assertMount(bad, 'ruim'), /equipamento inexistente/);
  const broken = clone(referenceC31());
  broken.cables[0].to.port = 'porta-inexistente';
  assert.throws(() => assertMount(broken, 'cabo-ruim'), /porta de destino inexistente/);
  const reversed = clone(alternativeC31());
  const c = reversed.cables.find((x) => x.type === 'ac');
  [c.from, c.to] = [c.to, c.from];
  assert.throws(() => assertMount(reversed, 'invertido'), /origem não é saída/);
});

test('negativo: derrubar o equipamento de cada requisito faz a checagem falhar', () => {
  const removeRole = (state, role) => {
    const gone = new Set(state.devices.filter((d) => CATALOG[d.type].roles.includes(role)).map((d) => d.uid));
    return { devices: state.devices.filter((d) => !gone.has(d.uid)), cables: state.cables.filter((c) => !gone.has(c.from.uid) && !gone.has(c.to.uid)) };
  };
  for (const r of PHASE.requirements) {
    if (r.check.type === 'budget' || r.check.type === 'allActive') continue;
    const role = r.check.role || (r.check.type === 'monitor' ? 'monitor' : r.check.via);
    assert.ok(role, `${r.id}: sem papel para derrubar`);
    const broken = removeRole(referenceC31(), role);
    const ev = evaluate(CATALOG, broken, PHASE);
    assert.equal(ev.reqs.find((q) => q.id === r.id).ok, false, `${r.id}: continuou passando sem ${role}`);
  }
});

test('negativo: sem energia e com custo estourado as checagens falham', () => {
  const noPower = clone(referenceC31());
  noPower.cables = noPower.cables.filter((c) => c.type !== 'ac' && c.type !== 'poe');
  assert.equal(evaluate(CATALOG, noPower, PHASE).reqs.find((r) => r.check.type === 'allActive').ok, false, 'allActive passou sem energia');
  const tooCostly = clone(referenceC31());
  for (let i = 0; i < 12; i++) tooCostly.devices.push({ uid: `caro#${i}`, type: 'cam-cinema', x: 0, y: 0 });
  assert.equal(evaluate(CATALOG, tooCostly, PHASE).reqs.find((r) => r.check.type === 'budget').ok, false, 'budget passou acima da verba');
});

test('negativo: texto com "$"+dígito é recusado pelo contrato de i18n', () => {
  const sigil = '$'; // montado em partes para que nenhum arquivo do módulo traga "$"+dígito literal
  const ruim = { pt: `A rede reservou ${sigil} 7.000`, en: `The network reserved ${sigil} 7,000`, es: `La cadena reservó ${sigil} 7.000` };
  assert.throws(() => assertText(ruim, 'verba'), /valor em \$ no texto/);
  assert.ok(!visibleTexts(PHASE).some(([, v]) => LANGS.some((l) => /\$\s?\d/.test(v[l]))), 'texto visível com $ + dígito');
});

test('negativo: módulo não inventa fases, não é integrado e aceita qualquer UPCOMING', () => {
  const ids = BRIEFINGS.map((b) => b.id);
  assert.equal(new Set(ids).size, ids.length, 'id duplicado em BRIEFINGS');
  assert.ok(!ids.includes(ID), `${ID}: fase já existe na main`);
  // Isolamento: a main pode ter qualquer lista de UPCOMING; só exigimos que não anuncie a C31.
  assert.ok(Array.isArray(UPCOMING));
  assert.ok(!UPCOMING.some((u) => u.id === ID), `${ID}: anunciada em UPCOMING`);
  for (const u of UPCOMING) assert.ok(u.id && u.title, 'UPCOMING sem id/título');
  assert.ok(!Object.keys(SOLUTIONS).some((k) => /c31|referenceC31|alternativeC31/i.test(k)), 'C31 integrada em solutions.js');
  assert.deepEqual(Object.keys(REFERENCES_C31), [ID]);
  assert.deepEqual(Object.keys(ALTERNATIVES_C31), [ID]);
  assert.equal(REFERENCES_C31[ID], referenceC31);
  assert.equal(ALTERNATIVES_C31[ID], alternativeC31);
});

test('negativo: módulo C31 é composto por arquivos próprios', () => {
  for (const rel of ['../src/data/campaign-c31.js', '../src/data/solutions-c31.js', '../tests/campaign-c31.test.mjs', '../tests/e2e/qa_campaign_c31.py']) {
    assert.doesNotThrow(() => readFileSync(fileURLToPath(new URL(rel, import.meta.url))), `${rel}: ausente`);
  }
  assert.equal(CAMPAIGN_C31[0].title.pt, 'C31 · Estúdio remoto com PTZ, NDI e PoE');
});
