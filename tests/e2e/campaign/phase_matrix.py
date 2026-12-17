#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Matriz positiva de homologação lida do próprio jogo.

Os ids de fase NÃO são mantidos à mão aqui: vêm de `BRIEFINGS` em
src/data/briefings.js via `node --input-type=module` com URL file:/// (o mesmo
truque dos e2e existentes, que funciona no Windows e no Linux). Para cada fase
também são lidos verba, nível mínimo, existência de solução de referência e
equipamentos da referência que faltam no catálogo.

A matriz positiva é: toda fase com solução de referência em `REFERENCES`,
menos as excluídas explicitamente com --exclude.

Saída JSON (fora do Git por padrão: %TEMP%/onair-qa-campaign):
  { generatedAt, root, commit, xpPerLevel, counts,
    positive: [ids...],
    configured: [fase...],       # fases com referência (o "configurado" de cada uma)
    unconfigured: [ids...],      # fases sem referência
    excluded: [{id, reason}],
    phases: [...] }             # inventário completo do jogo

Uso:
  python tests/e2e/campaign/phase_matrix.py
  python tests/e2e/campaign/phase_matrix.py --exclude c17-casamento-externo c23-feira-agro
  python tests/e2e/campaign/phase_matrix.py --out D:\\qa\\matriz.json
"""
from __future__ import annotations

import argparse
import json
import subprocess
import sys
import tempfile
from datetime import datetime, timezone
from pathlib import Path

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")

HERE = Path(__file__).resolve().parent
ROOT_DEFAULT = HERE.parents[2]
XP_PER_LEVEL_FALLBACK = 250


def _iso_now():
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


def _git_commit(root):
    try:
        return subprocess.check_output(
            ["git", "-C", str(root), "rev-parse", "HEAD"],
            text=True, stderr=subprocess.DEVNULL,
        ).strip()
    except Exception:
        return None


def _default_out():
    return Path(tempfile.gettempdir()) / "onair-qa-campaign" / "phase-matrix.json"


def load(root):
    """Inventário das fases do jogo: {xpPerLevel, phases: [...]}."""
    root = Path(root).resolve()
    uri = root.as_uri()
    js = (
        f"import {{ BRIEFINGS }} from {json.dumps(uri + '/src/data/briefings.js')};"
        f"import {{ REFERENCES }} from {json.dumps(uri + '/src/data/solutions.js')};"
        f"import {{ CATALOG }} from {json.dumps(uri + '/src/data/equipment.js')};"
        f"import {{ XP_PER_LEVEL }} from {json.dumps(uri + '/src/engine/graph.js')};"
        "const phases = BRIEFINGS.map((b) => {"
        "  let missing = [], refError = null;"
        "  if (REFERENCES[b.id]) {"
        "    try { const r = REFERENCES[b.id]();"
        "      missing = [...new Set(r.devices.map((d) => d.type).filter((t) => !CATALOG[t]))];"
        "    } catch (e) { refError = String((e && e.message) || e); }"
        "  }"
        "  return { id: b.id, title: b.title?.pt ?? b.title, minLevel: b.minLevel ?? 1,"
        "    budget: b.budget ?? null, hasRef: !!REFERENCES[b.id],"
        "    missingTypes: missing, refError };"
        "});"
        "console.log(JSON.stringify({ xpPerLevel: XP_PER_LEVEL, phases }));"
    )
    raw = subprocess.check_output(
        ["node", "--input-type=module", "-e", js], text=True, encoding="utf-8"
    )
    data = json.loads(raw)
    data["positive"] = [p["id"] for p in data["phases"] if p["hasRef"]]
    return data


def build(root, exclude=()):
    """Relatório completo da matriz positiva (o que vai para o JSON)."""
    root = Path(root).resolve()
    data = load(root)
    xp_per_level = data.get("xpPerLevel") or XP_PER_LEVEL_FALLBACK
    exclude = set(exclude or ())
    phases = []
    for p in data["phases"]:
        p = dict(p)
        p["xpRequired"] = max(0, (p["minLevel"] - 1) * xp_per_level)
        p["playable"] = bool(p["hasRef"]) and not p["missingTypes"] and not p["refError"]
        p["inMatrix"] = bool(p["hasRef"]) and p["id"] not in exclude
        phases.append(p)
    positive = [p["id"] for p in phases if p["inMatrix"]]
    configured = [p for p in phases if p["hasRef"]]
    unconfigured = [p["id"] for p in phases if not p["hasRef"]]
    excluded = [
        {"id": p["id"], "reason": "excluída com --exclude"}
        for p in phases if p["hasRef"] and p["id"] in exclude
    ]
    return {
        "generatedAt": _iso_now(),
        "root": str(root),
        "commit": _git_commit(root),
        "xpPerLevel": xp_per_level,
        "counts": {
            "phases": len(phases),
            "positive": len(positive),
            "configured": len(configured),
            "unconfigured": len(unconfigured),
            "excluded": len(excluded),
            "notPlayable": sum(1 for p in phases if p["hasRef"] and not p["playable"]),
        },
        "positive": positive,
        "configured": configured,
        "unconfigured": unconfigured,
        "excluded": excluded,
        "phases": phases,
    }


def main(argv=None):
    ap = argparse.ArgumentParser(description="Matriz positiva de homologação lida do jogo (node, file://).")
    ap.add_argument("--root", default=str(ROOT_DEFAULT), help="raiz do repositório do jogo")
    ap.add_argument("--out", default=None, help="arquivo JSON de saída (fora do Git)")
    ap.add_argument("--exclude", nargs="*", default=[], metavar="ID",
                    help="fases a tirar da matriz positiva (documentadas no JSON)")
    args = ap.parse_args(argv)
    root = Path(args.root).resolve()
    if not (root / "index.html").is_file():
        raise SystemExit(f"--root não parece a raiz do jogo (sem index.html): {root}")
    report = build(root, args.exclude)
    out = Path(args.out).resolve() if args.out else _default_out()
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    c = report["counts"]
    print(
        f"fases={c['phases']} matriz={c['positive']} configuradas={c['configured']} "
        f"sem solução={c['unconfigured']} não jogáveis={c['notPlayable']}"
    )
    print(f"commit: {report['commit']}")
    print(f"JSON: {out}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
