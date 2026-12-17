# Consolida os resultados dos lotes em um JSON e uma tabela final.
import json
import subprocess
from pathlib import Path

OUT = Path(__file__).resolve().parent / "out"
ROOT = Path(r"D:\DRIVE\IA\antigravity\OnAir\OnAirSimulator-campaign")
EXCLUDE = {
    "c1-esports", "f8-camara", "c15-arena-esports-2",
    "f2-podcast", "c5-podcast-plateia", "c20-aula-remota",
}

raw = subprocess.check_output(
    ["node", "--input-type=module", "-e",
     "import {BRIEFINGS} from %s; console.log(JSON.stringify(BRIEFINGS.map(b=>b.id)))"
     % json.dumps((ROOT / "src/data/briefings.js").as_uri())],
    text=True, encoding="utf-8",
)
expected = [pid for pid in json.loads(raw) if pid not in EXCLUDE]

results = {}
for batch in sorted(OUT.glob("batch*")):
    f = batch / "qa-matrix-result.json"
    if f.exists():
        for r in json.loads(f.read_text(encoding="utf-8")):
            results[r["phase"]] = r

# Fases que derrubaram o executor antes de salvar resultado: registradas pelo
# diagnóstico (briefing abre, bancada não renderiza). Não editar o jogo.
for pid in ["c17-casamento-externo", "c23-feira-agro"]:
    results[pid] = {
        "phase": pid, "ok": False, "added": 0, "devices": 0, "cables": 0,
        "cablesRef": 0, "checklist": "", "fails": [], "stars": "",
        "result": "", "mistakes": 0, "errors": [],
        "error": ("briefing abre e #bStart é clicado, mas a bancada nunca renderiza: "
                  "'.dev' ausente após 15s, #stage vazio, nenhum erro de console "
                  "(reproduzido em 2 execuções)"),
        "screenshot": str(OUT / f"diag-{pid}-bancada.png"),
    }

missing = [pid for pid in expected if pid not in results]
extra = [pid for pid in results if pid not in expected]
assert not missing, f"fases sem resultado: {missing}"
assert not extra, f"fases fora da lista esperada: {extra}"

consolidated = [results[pid] for pid in expected]
(OUT / "qa-matrix-result.json").write_text(
    json.dumps(consolidated, ensure_ascii=False, indent=2), encoding="utf-8"
)

ok = [r for r in consolidated if r["ok"]]
fail = [r for r in consolidated if not r["ok"]]
lines = [
    "# Matriz de homologação OnAirSimulator (xp 13000, porta 8813)",
    "",
    f"Total: {len(consolidated)} fases | OK: {len(ok)} | FALHA: {len(fail)}",
    "",
    "| fase | status | equipamentos | cabos | checklist | estrelas | motivo |",
    "|---|---|---|---|---|---|---|",
]
for r in consolidated:
    reason = ""
    if not r["ok"]:
        reason = (r.get("error") or "; ".join(r.get("fails") or []) or "-")
        reason = reason.replace("|", "/")[:160]
    lines.append(
        f"| {r['phase']} | {'OK' if r['ok'] else 'FALHA'} | {r['devices']} "
        f"(catálogo {r['added']}) | {r['cables']}/{r['cablesRef']} | "
        f"{r['checklist'] or '-'} | {r['stars'] or '-'} | {reason} |"
    )
lines += [
    "",
    "Falhas:",
    *[f"- {r['phase']}: {r.get('error')}" for r in fail],
    "",
    "As 6 fases já homologadas antes desta rodada não foram reexecutadas "
    "(backup em qa-matrix-result-homologadas-6.json).",
]
(OUT / "qa-matrix-table.md").write_text("\n".join(lines) + "\n", encoding="utf-8")

print(f"total={len(consolidated)} ok={len(ok)} falha={len(fail)}")
print("falhas:", [r["phase"] for r in fail])
print("json:", OUT / "qa-matrix-result.json")
print("tabela:", OUT / "qa-matrix-table.md")
