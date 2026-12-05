// Gera homologacao/data.json a partir do codigo real do jogo.
// Uso: node tools/homologacao/build-data.mjs
import { execSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { EQUIPMENT, CATALOG, CATEGORIES } from '../../src/data/equipment.js';
import { DEPARTMENTS } from '../../src/data/taxonomy.js';
import { CERTIFICATIONS } from '../../src/data/certifications.js';
import { ALL_PHASES, CHAPTERS, recommendedDifficulty } from '../../src/data/briefings.js';
import { REFERENCES } from '../../src/data/solutions.js';
import { PORTS } from '../../src/data/ports.js';
import { ROLES } from '../../src/data/roles.js';
import { bill, evaluate, stars } from '../../src/engine/graph.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const outDir = join(root, 'homologacao');
mkdirSync(outDir, { recursive: true });

const sh = (cmd) => {
  try { return execSync(cmd, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim(); }
  catch { return ''; }
};

let testOut = '';
let testOk = false;
try {
  testOut = execSync('npm test', { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  testOk = true;
} catch (e) {
  testOut = `${e.stdout || ''}\n${e.stderr || ''}`;
}
const num = (re, fallback = 0) => {
  const m = testOut.match(re);
  return m ? Number(m[1]) : fallback;
};

const iconIndex = JSON.parse(readFileSync(join(root, 'assets/icons/index.json'), 'utf8'));
const allIcons = Object.entries(iconIndex).flatMap(([cat, names]) => names.map((name) => `${cat}/${name}`));
const iconSet = new Set(allIcons);
const equipment = EQUIPMENT.map((e) => ({
  id: e.id,
  name: e.name,
  cat: e.cat,
  price: e.price,
  roles: e.roles,
  desc: e.desc,
  img: e.img || null,
  icon: e.icon || null,
  fixed: !!e.fixed,
  department: e.department,
  category: e.category,
  subcategory: e.subcategory,
  kind: e.kind,
  tier: e.tier,
  capacity: e.capacity,
  tags: e.tags,
  rank: e.rank,
  ports: (e.ports || []).map((p) => ({ id: p.id, dir: p.dir, type: p.type, req: !!p.req, label: p.label })),
  iconOk: e.img ? iconSet.has(e.img) && existsSync(join(root, `assets/icons/${e.img}.webp`)) : false,
}));

const phases = ALL_PHASES.map((b) => {
  const refFn = REFERENCES[b.id];
  const state = refFn ? refFn() : null;
  const cost = state ? bill(CATALOG, state).total : null;
  const ev = state ? evaluate(CATALOG, state, b) : null;
  const starResult = state && ev ? stars(CATALOG, state, b, { refCost: cost, mistakes: 0 }) : null;
  return {
    id: b.id, title: b.title, client: b.client, chapter: b.chapter, minLevel: b.minLevel, budget: b.budget, intro: !!b.intro, requires: b.requires || [], recommended: recommendedDifficulty(b),
    summary: b.summary, reqCount: b.requirements.length, referenceCost: cost,
    referenceOk: ev ? ev.allOk : false, stars: starResult ? starResult.stars : null,
    requirements: b.requirements.map((r) => ({ id: r.id, label: r.label, type: r.check.type, hint: r.hint })),
  };
});

const browserPath = join(outDir, 'qa-results.json');
const browserResults = existsSync(browserPath)
  ? JSON.parse(readFileSync(browserPath, 'utf8'))
  : { pass: null, fail: null, note: 'QA de navegador nao executado nesta geracao.' };

const checkpointPath = join(outDir, 'checkpoint.json');
const backlogPath = join(outDir, 'backlog.json');
const checkpoint = existsSync(checkpointPath) ? JSON.parse(readFileSync(checkpointPath, 'utf8')) : null;
const backlog = existsSync(backlogPath) ? JSON.parse(readFileSync(backlogPath, 'utf8')) : null;

const data = {
  project: 'OnAirSimulator',
  portal: 'Homologacao',
  generatedAt: new Date().toISOString(),
  branch: sh('git branch --show-current') || 'desconhecida',
  commit: sh('git rev-parse --short HEAD') || 'desconhecido',
  commitDate: sh('git log -1 --format=%cI') || null,
  baseline: checkpoint?.baseline || null,
  checkpoint,
  backlog,
  counts: {
    equipment: EQUIPMENT.length,
    selectable: EQUIPMENT.filter((e) => !e.fixed).length,
    catalog: EQUIPMENT.filter((e) => !e.fixed && e.kind !== 'professional').length,
    fixed: EQUIPMENT.filter((e) => e.fixed).length,
    categories: CATEGORIES.length,
    phases: ALL_PHASES.length,
    intro: ALL_PHASES.filter((b) => b.intro).length,
    operator: ALL_PHASES.filter((b) => b.chapter === 'Operador de montagem').length,
    production: ALL_PHASES.filter((b) => !b.intro && b.chapter !== 'Operador de montagem').length,
    campaign: ALL_PHASES.filter((b) => !b.intro).length,
    departments: DEPARTMENTS.length,
    professionals: EQUIPMENT.filter((e) => e.kind === 'professional').length,
    roles: Object.keys(ROLES).length,
    icons: allIcons.length,
    referencedIcons: equipment.filter((e) => e.img).length,
    missingIcons: equipment.filter((e) => e.img && !e.iconOk).length,
  },
  categories: CATEGORIES,
  departments: DEPARTMENTS,
  certifications: CERTIFICATIONS.map((c) => ({ id: c.id, name: c.name, desc: c.desc, phases: c.phases.length })),
  chapters: CHAPTERS,
  ports: Object.fromEntries(Object.entries(PORTS).map(([k, v]) => [k, { label: v.label, color: v.color, cost: v.cost, desc: v.desc }])),
  equipment,
  phases,
  tests: {
    ok: testOk,
    pass: num(/# pass (\d+)/),
    fail: num(/# fail (\d+)/),
    command: 'npm test',
    logTail: testOut.split('\n').slice(-12).join('\n'),
  },
  browser: browserResults,
};

writeFileSync(join(outDir, 'data.json'), JSON.stringify(data, null, 2));
console.log(`data.json: ${data.counts.equipment} equipamentos, ${data.counts.phases} fases, ${data.counts.icons} icones, testes ${data.tests.pass}/${data.tests.pass + data.tests.fail}`);
