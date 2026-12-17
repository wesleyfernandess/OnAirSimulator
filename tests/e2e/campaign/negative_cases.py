#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Variantes negativas E/F/G/O da matriz de homologação do OnAirSimulator.

Cada variante parte da MESMA montagem de referência feita pela UI real (o
runner monta equipamentos e cabos) e aplica uma perturbação pelo próprio
handler da interface:

  E  remove um equipamento obrigatório (o primeiro da referência cujo role
     atende a um requisito da fase);
  F  desconecta um cabo essencial (primeiro cabo que não é utilitário/controle);
  G  tira a energia (remove todos os cabos AC da bancada);
  O  estoura a verba (adiciona equipamentos até o total passar do orçamento).

Semântica: o caso negativo PASSA quando o jogo ACUSA o problema:
  - E/F/G: o checklist fica incompleto ou o teste não dá "No ar" (sem estrelas);
  - O: o indicador de verba estoura (`#tot.over`) e há requisito falhando.
Se o jogo ainda aprovar a bancada quebrada, o caso FALHA (buraco de validação).

Uso direto (delega ao runner):
  python tests/e2e/campaign/negative_cases.py --phases f1-forum
  python tests/e2e/campaign/negative_cases.py --all --variants E O --out D:\\qa
"""
from __future__ import annotations

import argparse
import json
import subprocess
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT_DEFAULT = HERE.parents[2]
NON_ESSENTIAL_CABLES = {"ac", "pilha", "lente", "dmx", "tally", "intercom", "genlock", "timecode"}
MAX_OVER_BUDGET_ADDITIONS = 16
_PRICES_CACHE = {}


# ---------------------------------------------------------------- helpers
def _save_state(page, pid):
    raw = page.evaluate("k => localStorage.getItem(k)", f"onair-bancada-{pid}")
    if not raw:
        return {"devices": [], "cables": []}
    return json.loads(raw).get("state", {}) or {"devices": [], "cables": []}


def _click_cable(page, cable_id):
    """Clica no cabo pelo mesmo handler da UI (coordenadas fora da bancada evita
    o desempate por proximidade quando cabos se cruzam)."""
    loc = page.locator(f'path[data-cable="{cable_id}"]')
    if loc.count() == 0:
        return False
    loc.first.dispatch_event("click", {"clientX": -10000, "clientY": -10000})
    page.wait_for_timeout(60)
    return True


def _phase_roles(root, pid, types):
    uri = Path(root).resolve().as_uri()
    js = (
        f"import {{ BRIEFINGS }} from {json.dumps(uri + '/src/data/briefings.js')};"
        f"import {{ CATALOG }} from {json.dumps(uri + '/src/data/equipment.js')};"
        f"const b = BRIEFINGS.find((x) => x.id === {json.dumps(pid)});"
        "const required = new Set();"
        "for (const r of (b && b.requirements) || []) {"
        "  const c = r.check || {};"
        "  if (c.role) required.add(c.role);"
        "  for (const x of c.roles || []) required.add(x);"
        "  if (c.perRole) { required.add(c.perRole.role); required.add(c.perRole.per); }"
        "}"
        f"const types = {json.dumps(sorted(types))};"
        "const roles = Object.fromEntries(types.map((t) => [t, (CATALOG[t] && CATALOG[t].roles) || []]));"
        "console.log(JSON.stringify({ required: [...required], roles }));"
    )
    raw = subprocess.check_output(
        ["node", "--input-type=module", "-e", js], text=True, encoding="utf-8"
    )
    return json.loads(raw)


def _prices(root):
    key = str(Path(root).resolve())
    if key not in _PRICES_CACHE:
        uri = Path(key).as_uri()
        js = (
            f"import {{ CATALOG }} from {json.dumps(uri + '/src/data/equipment.js')};"
            "const rows = Object.entries(CATALOG).map(([k, v]) => [k, v.price || 0]);"
            "rows.sort((a, b) => b[1] - a[1]);"
            "console.log(JSON.stringify(rows));"
        )
        raw = subprocess.check_output(
            ["node", "--input-type=module", "-e", js], text=True, encoding="utf-8"
        )
        _PRICES_CACHE[key] = json.loads(raw)
    return _PRICES_CACHE[key]


def _over_budget(page):
    return bool(page.evaluate(
        "() => !!(document.querySelector('#tot.over') || document.querySelector('#costBar.over'))"
    ))


# ---------------------------------------------------------------- variantes
def variant_remove_device(cfg, page, pid, mapping, ref):
    types = {d["type"] for d in ref["devices"] if not d["fixed"]}
    info = _phase_roles(cfg.root, pid, types)
    required = set(info["required"])
    chosen = None
    for d in ref["devices"]:
        if d["fixed"]:
            continue
        uid = mapping.get(d["uid"])
        if not uid:
            continue
        if set(info["roles"].get(d["type"], [])) & required:
            chosen = (uid, d["type"])
            break
    if not chosen:  # fallback: último equipamento não fixo da referência
        for d in reversed(ref["devices"]):
            if not d["fixed"] and mapping.get(d["uid"]):
                chosen = (mapping[d["uid"]], d["type"])
                break
    if not chosen:
        return {"detail": "nenhum equipamento não fixo para remover", "overBudget": False}
    uid, typ = chosen
    page.locator(f'.dev[data-uid="{uid}"] .x').click()
    page.wait_for_timeout(150)
    gone = page.locator(f'.dev[data-uid="{uid}"]').count() == 0
    return {"detail": f"removido {typ} ({uid}); fora da bancada={gone}", "overBudget": False}


def variant_cut_cable(cfg, page, pid, mapping, ref):
    if not ref["cables"]:
        return {"detail": "referência sem cabos", "overBudget": False}
    essential = next((c for c in ref["cables"] if c["type"] not in NON_ESSENTIAL_CABLES), ref["cables"][0])
    src = (mapping[essential["from"]["uid"]], essential["from"]["port"])
    dst = (mapping[essential["to"]["uid"]], essential["to"]["port"])
    cables = _save_state(page, pid).get("cables", [])
    target = next(
        (c for c in cables
         if (c["from"]["uid"], c["from"]["port"]) == src and (c["to"]["uid"], c["to"]["port"]) == dst),
        None,
    ) or next((c for c in cables if c["type"] == essential["type"]), None)
    if target is None:
        return {"detail": f"cabo {essential['type']} não encontrado no save", "overBudget": False}
    before = len(cables)
    clicked = _click_cable(page, target["id"])
    after = len(_save_state(page, pid).get("cables", []))
    return {
        "detail": f"cabo {target['type']} {src[0]}:{src[1]} -> {dst[0]}:{dst[1]} clicado={clicked}; cabos {before}->{after}",
        "overBudget": False,
    }


def variant_cut_power(cfg, page, pid, mapping, ref):
    ac_ids = [c["id"] for c in _save_state(page, pid).get("cables", []) if c["type"] == "ac"]
    removed = sum(1 for cid in ac_ids if _click_cable(page, cid))
    remaining = len([c for c in _save_state(page, pid).get("cables", []) if c["type"] == "ac"])
    return {"detail": f"cabos AC removidos={removed}; restantes={remaining}", "overBudget": False}


def variant_over_budget(cfg, page, pid, mapping, ref):
    added, over = [], False
    for typ, price in _prices(cfg.root):
        if len(added) >= MAX_OVER_BUDGET_ADDITIONS:
            break
        if price <= 0 or over:
            continue
        for _ in range(4):
            if _over_budget(page):
                over = True
                break
            try:
                cfg.qa.add_device(page, typ)
                added.append(typ)
            except cfg.qa.QAError:
                break  # tipo esgotado/sem slot: tenta o próximo
            if len(added) >= MAX_OVER_BUDGET_ADDITIONS:
                break
    over = over or _over_budget(page)
    total = page.locator("#tot").inner_text().strip()
    return {"detail": f"adicionados={added}; total='{total}'; over={over}", "overBudget": over}


VARIANTS = {
    "E": {"name": "remove equipamento obrigatório", "apply": variant_remove_device},
    "F": {"name": "desconecta cabo essencial", "apply": variant_cut_cable},
    "G": {"name": "tira energia (cabos AC)", "apply": variant_cut_power},
    "O": {"name": "estoura a verba", "apply": variant_over_budget},
}


# ---------------------------------------------------------------- CLI
def main(argv=None):
    ap = argparse.ArgumentParser(description="Variantes negativas E/F/G/O (delega ao runner).")
    ap.add_argument("--root", default=str(ROOT_DEFAULT))
    ap.add_argument("--port", type=int, default=8807)
    ap.add_argument("--xp", type=int, default=None)
    sel = ap.add_mutually_exclusive_group(required=True)
    sel.add_argument("--phases", nargs="+", metavar="ID")
    sel.add_argument("--all", action="store_true")
    ap.add_argument("--variants", nargs="+", default=list(VARIANTS), choices=list(VARIANTS))
    ap.add_argument("--out", default=None)
    ap.add_argument("--headed", action="store_true")
    ap.add_argument("--no-serve", action="store_true")
    ap.add_argument("--resume", action="store_true")
    ap.add_argument("--retry-failed", action="store_true")
    args = ap.parse_args(argv)

    import runner

    argv2 = ["--root", args.root, "--port", str(args.port), "--negative", "--variants", *args.variants]
    argv2 += ["--all"] if args.all else ["--phases", *args.phases]
    if args.xp is not None:
        argv2 += ["--xp", str(args.xp)]
    if args.out:
        argv2 += ["--out", args.out]
    if args.headed:
        argv2 += ["--headed"]
    if args.no_serve:
        argv2 += ["--no-serve"]
    if args.resume:
        argv2 += ["--resume"]
    if args.retry_failed:
        argv2 += ["--retry-failed"]
    return runner.main(argv2)


if __name__ == "__main__":
    sys.exit(main())
