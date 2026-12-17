"""Números de balanceamento lidos dos dados do jogo (via node), para os e2e não quebrarem a cada rebalanceamento.

PHASES[id] = { budget, refCost, profit, nreq, minLevel, efficiency, mistakes, title }  (dificuldade Normal)
  - budget: verba do briefing; refCost: custo da referência (bill() do motor sobre REFERENCES[id]());
  - profit: budget - refCost (o que o resultado mostra em "Sobrou $ X de lucro" com a referência);
  - nreq: número de requisitos (= itens do checklist).
DIFFS[id] = perfil de dificuldade (budgetFactor, efficiencyDelta, ...); PRICES[tipo] = diária do catálogo.
XP_PER_LEVEL, XP_PER_STAR = 100 (applyResult).
money(n) formata como a UI ("$ 3.069"; espaço normal, os scripts já normalizam o \\xa0).
"""
import json, os, subprocess
from pathlib import Path

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
JS_ROOT = Path(ROOT).as_uri()  # file:///... : ESM não aceita 'D:\...' no Windows (e vale no Linux)

_JS = f"""
import {{ BRIEFINGS, DIFFICULTIES }} from '{JS_ROOT}/src/data/briefings.js';
import {{ REFERENCES }} from '{JS_ROOT}/src/data/solutions.js';
import {{ CATALOG }} from '{JS_ROOT}/src/data/equipment.js';
import {{ bill, applyDifficulty, XP_PER_LEVEL }} from '{JS_ROOT}/src/engine/graph.js';
const phases = {{}};
for (const b of BRIEFINGS) {{
  const ref = REFERENCES[b.id] ? bill(CATALOG, REFERENCES[b.id]()).total : null;
  const byDiff = Object.fromEntries(DIFFICULTIES.map(d => [d.id, applyDifficulty(b, d).budget]));
  phases[b.id] = {{ budget: b.budget ?? null, refCost: ref, profit: b.budget != null && ref != null ? b.budget - ref : null,
    nreq: b.requirements.length, minLevel: b.minLevel ?? 1, efficiency: b.stars?.efficiency ?? 1.05,
    mistakes: b.stars?.mistakes ?? 0, budgetBy: byDiff, title: b.title?.pt ?? b.title }};
}}
const prices = Object.fromEntries(Object.entries(CATALOG).map(([k, v]) => [k, v.price]));
console.log(JSON.stringify({{ phases, diffs: Object.fromEntries(DIFFICULTIES.map(d => [d.id, d])), prices, XP_PER_LEVEL }}));
"""
_D = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', _JS]))
PHASES, DIFFS, PRICES = _D['phases'], _D['diffs'], _D['prices']
XP_PER_LEVEL = _D['XP_PER_LEVEL']
XP_PER_STAR = 100


def money(n):
    """Mesmo formato da UI (toLocaleString pt-BR), com espaço normal: 3069 -> '$ 3.069', -19 -> '- $ 19'."""
    s = f'{abs(int(n)):,}'.replace(',', '.')
    return ('- ' if n < 0 else '') + '$ ' + s


def thousands(n):
    """Só o número com ponto de milhar: 4750 -> '4.750'."""
    return f'{int(n):,}'.replace(',', '.')


def xp_for_level(level):
    return (level - 1) * XP_PER_LEVEL
