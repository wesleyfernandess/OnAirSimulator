"""QA da campanha C10-C12 como MÓDULO ISOLADO (Playwright/Chromium).

O módulo não é integrado em BRIEFINGS/solutions.js: a QA importa os dois arquivos
diretamente no navegador e valida dados, i18n e montagens contra o catálogo e o motor
da main. Isso evita depender de card/UI que ainda não existe.

Uso: python tests/e2e/qa_campaign_c10_c12.py
Porta: QA_PORT=<porta> ou homologacao/server.port (padrão 8080).
Screenshots em homologacao/evidencias/. Imprime OK/FALHA e termina com 1 se houver falha.
"""
import os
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


PROBE = """async () => {
  const mod = await import('/src/data/campaign-c10-c12.js');
  const sol = await import('/src/data/solutions-c10-c12.js');
  const cat = await import('/src/data/equipment.js');
  const eng = await import('/src/engine/graph.js');
  const i18n = await import('/src/i18n/i18n.js');
  const bf = await import('/src/data/briefings.js');
  const base = await import('/src/data/solutions.js');
  const phases = mod.CAMPAIGN_C10_C12;
  const ids = phases.map(b => b.id);
  const refs = sol.REFERENCES_C10_C12;
  const alts = sol.ALTERNATIVES_C10_C12;
  const langs = ['pt', 'en', 'es'];
  const texts = [];
  const addText = (path, value) => texts.push([path, value]);
  for (const b of phases) {
    addText(b.id + '.title', b.title); addText(b.id + '.chapter', b.chapter);
    addText(b.id + '.client', b.client); addText(b.id + '.summary', b.summary);
    b.rundown.forEach(([time, item, detail], i) => {
      addText(b.id + '.rundown.' + i + '.item', item);
      addText(b.id + '.rundown.' + i + '.detail', detail);
    });
    b.notes.forEach((n, i) => addText(b.id + '.notes.' + i, n));
    for (const r of b.requirements) {
      addText(b.id + '/' + r.id + '.label', r.label);
      addText(b.id + '/' + r.id + '.hint', r.hint);
    }
  }
  const badLang = texts.filter(([path, v]) => !v || typeof v !== 'object' ||
    langs.some(c => typeof v[c] !== 'string' || !v[c].trim())).map(([path]) => path);
  const badMoney = texts.filter(([path, v]) => langs.some(c => /(R\\$|\\$\\s?\\d)/.test(v[c] || ''))).map(([path]) => path);
  const txOk = i18n.tx(phases[0].title, 'en') === 'C10 · Outdoor live stream over 4G' &&
    i18n.tx(phases[1].title, 'es') === 'C11 · Graduación con pantalla y cámara remota' &&
    i18n.tx(phases[2].chapter, 'en') === 'Small productions';
  const labelOk = phases.every(b => b.requirements.every(r => String(r.label) === r.label.pt));

  const badMount = [], badEval = [], costs = [], diffFails = [];
  for (const id of ids) {
    const b = phases.find(x => x.id === id);
    for (const [tag, set] of [['ref', refs], ['alt', alts]]) {
      const fn = set[id];
      if (typeof fn !== 'function') { badMount.push(id + '/' + tag + ':sem-funcao'); continue; }
      const state = fn();
      for (const d of state.devices) if (!cat.CATALOG[d.type]) badMount.push(id + '/' + tag + ':' + d.type);
      const ev = eng.evaluate(cat.CATALOG, state, b);
      for (const r of ev.reqs) if (!r.ok) badEval.push(id + '/' + tag + ':' + r.id);
      if (eng.findProblem(cat.CATALOG, state, b)) badEval.push(id + '/' + tag + ':findProblem');
      costs.push([id + '/' + tag, eng.bill(cat.CATALOG, state).total, b.budget]);
    }
    for (const d of bf.DIFFICULTIES) {
      const p = eng.applyDifficulty(b, d);
      const state = refs[id]();
      const cost = eng.bill(cat.CATALOG, state).total;
      const scored = eng.stars(cat.CATALOG, state, p, { refCost: cost, mistakes: 0 });
      if (cost > p.budget || scored.stars !== 3 || eng.findProblem(cat.CATALOG, state, p)) {
        diffFails.push(id + '/' + d.id + ':' + scored.stars + '/' + cost + '>' + p.budget);
      }
    }
  }
  const mainIds = bf.BRIEFINGS.map(b => b.id);
  return {
    ids, phaseCount: phases.length,
    minLevels: phases.map(b => b.minLevel),
    budgets: phases.map(b => b.budget),
    textCount: texts.length, badLang, badMoney, txOk, labelOk,
    badMount, badEval, costs, diffFails,
    difficulties: bf.DIFFICULTIES.map(d => d.id),
    isolated: !ids.some(id => mainIds.includes(id) || Object.prototype.hasOwnProperty.call(base.REFERENCES, id)),
    upcoming: bf.UPCOMING.map(u => u.id),
  };
}"""

with sync_playwright() as p:
    browser = p.chromium.launch()
    ctx = browser.new_context(locale='pt-BR', viewport={'width': 1440, 'height': 900})
    page = ctx.new_page()
    page.on('console', lambda m: CONSOLE.append(m.text) if m.type == 'error' else None)
    page.on('pageerror', lambda e: CONSOLE.append(str(e)))
    page.goto(BASE)
    page.wait_for_timeout(400)
    page.screenshot(path=os.path.join(OUT, 'campaign-c10-c12-main.png'), full_page=True)

    try:
        r = page.evaluate(PROBE)
    except Exception as exc:  # import/execução quebrou: falha explícita, não silenciosa
        check('módulos C10–C12 importam no navegador', False, str(exc)[:180])
        r = None

    if r:
        check('módulos C10–C12 importam no navegador', True)
        check('três fases com ids próprios', r['phaseCount'] == 3 and r['ids'] == [
            'c10-externa-4g', 'c11-formatura-telao', 'c12-podcast-ifb'], ','.join(r['ids']))
        check('níveis crescentes', r['minLevels'] == sorted(r['minLevels']), str(r['minLevels']))
        check(f"textos pt/en/es completos ({r['textCount']})", not r['badLang'], ' | '.join(r['badLang'][:3]))
        check('nenhum texto com $ Seguido de dígito', not r['badMoney'], ' | '.join(r['badMoney'][:3]))
        check('traduções oficiais e rótulos próprios', r['txOk'] and r['labelOk'])
        check('referências e alternativas usam equipamentos reais', not r['badMount'], ' | '.join(r['badMount'][:3]))
        check('todas as checagens e findProblem passam', not r['badEval'], ' | '.join(r['badEval'][:3]))
        over = [f'{tag}:{cost}>{budget}' for tag, cost, budget in r['costs'] if cost > budget]
        check('referências e alternativas dentro da verba', not over, ' | '.join(over[:3]))
        check('aprovadas em fácil/normal/profissional', r['difficulties'] == ['facil', 'normal', 'profissional'] and not r['diffFails'], ' | '.join(r['diffFails'][:3]))
        check('módulo isolado não altera main', r['isolated'] and all(x not in r['upcoming'] for x in r['ids']))

    check('sem erro de console/página', not CONSOLE, ' | '.join(CONSOLE[:3]))
    browser.close()

falhas = [x for x in RESULTS if not x[0]]
print(f'\n{len(RESULTS) - len(falhas)}/{len(RESULTS)} verificações OK; screenshots em {OUT}')
raise SystemExit(1 if falhas else 0)
