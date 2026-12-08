"""QA da campanha C31 como módulo isolado (importado no navegador).

O lote NÃO é integrado em BRIEFINGS/solutions.js: cards e briefing da UI continuam
intactos. Este QA valida no navegador real que o módulo carrega, que o i18n pt/en/es
é completo, que a referência (PoE) e a alternativa (AC direto) passam no motor em
fácil/normal/profissional e que os negativos falham.

Nota: a main ainda não traz no catálogo os itens da expansão homologada usados pela
C31. O QA os injeta em memória com as definições verbatim da fonte, sem tocar nos
arquivos do catálogo. A integração jogável depende do PR desses itens.

Uso: python tests/e2e/qa_campaign_c31.py
Porta: QA_PORT=<porta> ou homologacao/server.port (padrão 8080).
Screenshots em homologacao/evidencias/. Imprime OK/FALHA e termina com 1 se houver falha.
"""
import json, os
from playwright.sync_api import sync_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
PORT = os.environ.get('QA_PORT')
if not PORT:
    f = os.path.join(ROOT, 'homologacao', 'server.port')
    if os.path.exists(f):
        PORT = open(f, encoding='utf-8').read().strip()
PORT = PORT or '8080'
BASE = f'http://127.0.0.1:{PORT}/'
OUT = os.path.join(ROOT, 'homologacao', 'evidencias')
os.makedirs(OUT, exist_ok=True)

RESULTS, CONSOLE = [], []


def check(name, cond, info=''):
    RESULTS.append((bool(cond), name, info))
    print(('OK    ' if cond else 'FALHA ') + name + (f'  [{info}]' if info else ''), flush=True)


PAGE_JS = """
async () => {
  const out = [];
  const add = (name, ok, info = '') => out.push({ name, ok: !!ok, info: String(info) });
  const camp = await import('/src/data/campaign-c31.js');
  const sol = await import('/src/data/solutions-c31.js');
  const { CATALOG: MAIN_CATALOG, EQUIPMENT } = await import('/src/data/equipment.js');
  const { PORTS, PHYSICAL_CABLES } = await import('/src/data/ports.js');
  const { evaluate, bill, stars, findProblem, applyDifficulty } = await import('/src/engine/graph.js');
  const { BRIEFINGS, UPCOMING, DIFFICULTIES } = await import('/src/data/briefings.js');
  const { tx } = await import('/src/i18n/i18n.js');

  // Fixture verbatim da homologacao-expansao, somente em memória.
  if (!PORTS.ctrl) PORTS.ctrl = { color: '#8b949e', cost: 5,
    label: { pt: 'Controle', en: 'Control', es: 'Control' },
    cable: { pt: 'Cabo de controle PTZ', en: 'PTZ control cable', es: 'Cable de control PTZ' },
    desc: { pt: 'Comanda pan, tilt, zoom e presets da camera.', en: 'Commands pan, tilt, zoom and presets.', es: 'Comanda pan, tilt, zoom y presets.' } };
  for (const t of ['ctrl', 'ndi']) if (!PHYSICAL_CABLES.includes(t)) PHYSICAL_CABLES.push(t);
  const P = (dir, type, n = 1, req = false) => Array.from({ length: n }, (_, i) => ({
    id: `${dir}-${type}-${i + 1}`, dir, type, req,
    label: PORTS[type]?.label ?? { pt: type, en: type, es: type }
  }));
  const AC = P('in', 'ac', 1, true);
  const EXTRA = {
    'cam-ptz-ndi': { id: 'cam-ptz-ndi', cat: 'Vídeo', icon: 'camera', name: 'Câmera PTZ 20x NDI', price: 450,
      roles: ['camera', 'camera-ptz'], desc: 'PTZ NDI com AC ou PoE e controle separado.',
      ports: [...P('out', 'sdi', 2), ...P('out', 'hdmi'), ...P('out', 'ndi'), ...P('in', 'ac'), ...P('in', 'poe'), ...P('in', 'ctrl')],
      altReq: [['in-ac-1', 'in-poe-1']] },
    'conv-ndi-hdmi': { id: 'conv-ndi-hdmi', cat: 'Vídeo', icon: 'conv', name: 'Decoder NDI → HDMI', price: 380,
      roles: ['decoder'], desc: 'Recebe NDI e devolve HDMI.', ports: [...P('in', 'ndi'), ...P('out', 'hdmi'), ...AC] },
    'conv-ndi-hdmi-4': { id: 'conv-ndi-hdmi-4', cat: 'Vídeo', icon: 'conv', name: 'Decodificador NDI 4× HDMI', price: 800,
      roles: ['decoder'], desc: 'Recebe NDI e entrega quatro HDMI.', ports: [...P('in', 'ndi'), ...P('out', 'hdmi', 4), ...AC] },
    'switch-rede-poe-8': { id: 'switch-rede-poe-8', cat: 'Rede', icon: 'globe', name: 'Switch PoE 8 portas', price: 300,
      roles: [], desc: 'Oito saídas PoE e dois uplinks.', ports: [...P('in', 'rj45', 8), ...P('out', 'rj45', 2), ...P('out', 'poe', 8), ...AC] },
    'switch-rede-12': { id: 'switch-rede-12', cat: 'Rede', icon: 'globe', name: 'Switch de rede 12 portas', price: 180,
      roles: [], desc: 'Doze portas e dois uplinks.', ports: [...P('in', 'rj45', 12), ...P('out', 'rj45', 2), ...AC] },
    'switcher-sdi': { id: 'switcher-sdi', cat: 'Vídeo', icon: 'switcher', name: 'Mesa de corte 8× SDI', price: 700,
      roles: ['mixer'], desc: 'Mesa SDI com saída de controle PTZ.',
      ports: [...P('in', 'sdi', 8), ...P('out', 'sdi', 2), ...P('in', 'xlr', 2), ...P('out', 'rj45'), ...P('out', 'ctrl'), ...AC] }
  };
  const CATALOG = { ...MAIN_CATALOG, ...EXTRA };

  const ID = 'c31-estudio-ptz-remoto';
  const phases = camp.CAMPAIGN_C31;
  const b = phases[0];
  const langs = ['pt', 'en', 'es'];
  const sets = [['ref', sol.REFERENCES_C31], ['alt', sol.ALTERNATIVES_C31]];

  add('módulo carrega no navegador', phases.length === 1 && b.id === ID);
  add('título e capítulo em pt/en/es', langs.every(l => {
    const v = b.title; return v && typeof v[l] === 'string' && v[l].includes(' · ') && b.chapter[l];
  }));
  add('tx() resolve en/es', tx(b.title, 'en') === 'C31 · Remote studio with PTZ, NDI and PoE' &&
    tx(b.title, 'es') === 'C31 · Estudio remoto con PTZ, NDI y PoE');

  const texts = [[`${b.id}.title`, b.title], [`${b.id}.client`, b.client], [`${b.id}.summary`, b.summary], [`${b.id}.chapter`, b.chapter]];
  b.rundown.forEach(([time, item, detail], i) => {
    texts.push([`${b.id}.rundown.${i}.item`, item], [`${b.id}.rundown.${i}.detail`, detail]);
  });
  b.notes.forEach((n, i) => texts.push([`${b.id}.notes.${i}`, n]));
  for (const r of b.requirements) texts.push([`${b.id}/${r.id}.label`, r.label], [`${b.id}/${r.id}.hint`, r.hint]);
  const langKeys = langs.slice().sort().join(',');
  const bad = texts.filter(([path, v]) => !v || typeof v !== 'object' ||
    Object.keys(v).sort().join(',') !== langKeys ||
    !langs.every(l => typeof v[l] === 'string' && v[l].trim() && !/(R\\$|\\$\\s?\\d)/.test(v[l])));
  add('todo texto visível tem pt/en/es e sem $ + dígito', bad.length === 0, bad.slice(0, 3).map(x => x[0]).join(', '));
  add('requisitos próprios da fonte', b.requirements.length === 12 && b.requirements.every(r => r.label.pt && r.hint.pt && r.check.type));
  const fixed = new Set(EQUIPMENT.filter(e => e.fixed).map(e => e.id));
  add('venue fixo', b.venue.every(v => fixed.has(v)));

  const clone = (s) => ({ devices: s.devices.map(d => ({ ...d })), cables: s.cables.map(c => ({ ...c, from: { ...c.from }, to: { ...c.to } })) });
  const mountOk = (st) => {
    const byUid = new Map(st.devices.map(d => [d.uid, d]));
    const used = new Set();
    for (const d of st.devices) if (!CATALOG[d.type]) return false;
    for (const c of st.cables) {
      const a = byUid.get(c.from.uid), z = byUid.get(c.to.uid);
      if (!a || !z) return false;
      const pa = CATALOG[a.type].ports.find(p => p.id === c.from.port);
      const pz = CATALOG[z.type].ports.find(p => p.id === c.to.port);
      if (!pa || !pz || pa.dir !== 'out' || pz.dir !== 'in' || pa.type !== pz.type || pa.type !== c.type) return false;
      for (const ref of [c.from, c.to]) { const k = ref.uid + '/' + ref.port; if (used.has(k)) return false; used.add(k); }
    }
    return true;
  };

  for (const [tag, set] of sets) {
    const fn = set[ID];
    add(`${tag}: função presente`, typeof fn === 'function');
    const st = fn();
    const ev = evaluate(CATALOG, st, b);
    const cost = bill(CATALOG, st).total;
    const scored = stars(CATALOG, st, b, { refCost: cost, mistakes: 0 });
    add(`${tag}: montagem e requisitos`, mountOk(st) && ev.allOk, ev.reqs.filter(r => !r.ok).map(r => r.id).join(', '));
    add(`${tag}: verba e 3 estrelas`, cost <= b.budget && scored.stars === 3 && findProblem(CATALOG, st, b) === null, `${cost}/${b.budget}`);
  }

  const refCost = bill(CATALOG, sol.REFERENCES_C31[ID]()).total;
  const altCost = bill(CATALOG, sol.ALTERNATIVES_C31[ID]()).total;
  add('alternativa dentro da folga ref×efficiency da fase', altCost <= refCost * b.stars.efficiency, `${altCost}/${Math.round(refCost * b.stars.efficiency * 100) / 100}`);
  // Cada montagem aprovada é avaliada contra o próprio setup enxuto: no perfil
  // profissional o critério é 1,00 e a alternativa (decoder 4×) fica acima da ref.
  for (const d of DIFFICULTIES) {
    const bb = applyDifficulty(b, d);
    for (const [tag, set] of sets) {
      const st = set[ID]();
      const cost = bill(CATALOG, st).total;
      const scored = stars(CATALOG, st, bb, { refCost: cost, mistakes: 0 });
      add(`${tag}/${d.id}: aprovada`, cost <= bb.budget && scored.stars === 3 && findProblem(CATALOG, st, bb) === null, `${cost}/${bb.budget}`);
    }
  }

  const ref = sol.referenceC31(), alt = sol.alternativeC31();
  const camRef = ref.devices.find(d => d.type === 'cam-ptz-ndi'), camAlt = alt.devices.find(d => d.type === 'cam-ptz-ndi');
  add('referência usa PoE na câmera', !!camRef && ref.cables.some(c => c.to.uid === camRef.uid && c.type === 'poe'));
  add('alternativa usa AC direto na câmera', !!camAlt && alt.cables.some(c => c.to.uid === camAlt.uid && c.type === 'ac'));
  add('alternativa sem PoE', !alt.cables.some(c => c.type === 'poe'));
  add('NDI, ctrl e tally presentes nas duas', [ref, alt].every(s =>
    s.cables.some(c => c.type === 'ndi') && s.cables.some(c => c.type === 'ctrl') && s.cables.some(c => c.type === 'tally')));
  add('assinaturas de referência e alternativa distintas',
    [...new Set(ref.devices.map(d => d.type))].sort().join('|') !== [...new Set(alt.devices.map(d => d.type))].sort().join('|'));

  const noPower = clone(sol.REFERENCES_C31[ID]());
  noPower.cables = noPower.cables.filter(c => c.type !== 'ac' && c.type !== 'poe');
  add('negativo: sem energia falha', !evaluate(CATALOG, noPower, b).reqs.find(r => r.check.type === 'allActive').ok);
  const noDecoder = clone(sol.REFERENCES_C31[ID]());
  const gone = new Set(noDecoder.devices.filter(d => CATALOG[d.type].roles.includes('decoder')).map(d => d.uid));
  noDecoder.devices = noDecoder.devices.filter(d => !gone.has(d.uid));
  noDecoder.cables = noDecoder.cables.filter(c => !gone.has(c.from.uid) && !gone.has(c.to.uid));
  add('negativo: sem decoder falha', !evaluate(CATALOG, noDecoder, b).reqs.find(r => r.id === 'decoder').ok);
  const tooCostly = clone(sol.REFERENCES_C31[ID]());
  for (let i = 0; i < 12; i++) tooCostly.devices.push({ uid: 'caro#' + i, type: 'cam-cinema', x: 0, y: 0 });
  add('negativo: verba estourada falha', !evaluate(CATALOG, tooCostly, b).reqs.find(r => r.check.type === 'budget').ok);
  const brokenPort = clone(sol.REFERENCES_C31[ID]());
  brokenPort.cables[0].to.port = 'porta-inexistente';
  add('negativo: porta inexistente recusada', !mountOk(brokenPort));

  const ids = BRIEFINGS.map(x => x.id);
  add(' isolamento: C31 não em BRIEFINGS/UPCOMING', !ids.includes(ID) && !UPCOMING.some(u => u.id === ID));

  return { checks: out, cards: document.querySelectorAll('[data-play^="c31-"]').length };
}
"""

with sync_playwright() as p:
    browser = p.chromium.launch()
    ctx = browser.new_context(locale='pt-BR', viewport={'width': 1440, 'height': 900})
    page = ctx.new_page()
    page.on('console', lambda m: CONSOLE.append(m.text) if m.type == 'error' else None)
    page.on('pageerror', lambda e: CONSOLE.append(str(e)))
    page.goto(BASE)
    page.wait_for_timeout(500)

    result = page.evaluate(PAGE_JS)
    for c in result['checks']:
        check(c['name'], c['ok'], c['info'])
    check('cards C31 ausentes da UI (módulo isolado)', result['cards'] == 0, str(result['cards']))
    check('sem erro de console/página', not CONSOLE, ' | '.join(CONSOLE[:3]))

    linhas = [('OK' if ok else 'FALHA') + '  ' + name + (f'  [{info}]' if info else '')
              for ok, name, info in RESULTS]
    page.evaluate("(s) => { let p = document.getElementById('qa-c31'); if (!p) { p = document.createElement('pre'); p.id = 'qa-c31'; p.style.cssText = 'position:fixed;left:8px;top:8px;z-index:9999;max-height:90vh;overflow:auto;background:#fff;color:#111;padding:8px;font:11px monospace'; document.body.appendChild(p); } p.textContent = s; }",
                  '\n'.join(linhas))
    page.screenshot(path=os.path.join(OUT, 'campaign-c31-module.png'), full_page=True)
    browser.close()

falhas = [r for r in RESULTS if not r[0]]
print(f'\n{len(RESULTS) - len(falhas)}/{len(RESULTS)} verificações OK; screenshots em {OUT}')
raise SystemExit(1 if falhas else 0)
