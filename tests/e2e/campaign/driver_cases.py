#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Casos de teste das primitivas do driver (Playwright real).

Cobre os cenários que quebravam a matriz antiga, sempre pela UI real:

  sem-infra       C17 (venue []): a fase abre pronta com 0 equipamentos e o
                  jogador consegue montar comprando tudo no catálogo;
  so-tomada       C10 (venue [tomada]): 1 fixo que NÃO pertence à referência
                  não pode ser contado como "equipamento novo" no próximo
                  arrasto (o bug do mount_reference);
  so-internet     C29 (venue [internet]): o fixo é associado ao uid real e a
                  referência o reutiliza em vez de comprar outro;
  infra-completa  C31 (venue [tomada, internet]): os dois fixos mapeados;
  reload-vazio    C17: recarrega com bancada vazia e a fase continua montável;
  reload-parcial  C10: compra parte da referência, recarrega e o mount_reference
                  reusa o que existe e compra SÓ o que falta.

Uso (na raiz do repositório):
  python tests/e2e/campaign/driver_cases.py
  python tests/e2e/campaign/driver_cases.py --cases sem-infra reload-parcial
"""
from __future__ import annotations

import argparse
import json
import sys
import tempfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
if str(HERE) not in sys.path:
    sys.path.insert(0, str(HERE))

import runner  # noqa: E402  (StaticServer + load_qa_phase)
import modes  # noqa: E402
import ui_driver as ui  # noqa: E402

# Uma fase real por cenário de venue (ids existentes nas duas versões).
CASES = {
    "sem-infra": "c17-casamento-externo",      # venue []
    "so-tomada": "c10-externa-4g",             # venue [local-tomada]
    "so-internet": "c29-formatura-militar",    # venue [local-internet]
    "infra-completa": "c31-estudio-ptz-remoto",  # venue [local-tomada, local-internet]
    "reload-vazio": "c17-casamento-externo",
    "reload-parcial": "c10-externa-4g",
}
ORDER = list(CASES)


def type_of(uid):
    return uid.rsplit("#", 1)[0]


def ref_subset(ref, loose=2, include_fixed=True):
    """Subconjunto da referência: fixos dela + os N primeiros itens comprados."""
    devs = [dict(d) for d in ref["devices"] if d["fixed"]] if include_fixed else []
    devs += [dict(d) for d in ref["devices"] if not d["fixed"]][:loose]
    return {**ref, "devices": devs, "cables": []}


def with_venue(ref, venue):
    """Acrescenta à referência os fixos do venue que ela não traz (ex. C10)."""
    have = {d["type"] for d in ref["devices"] if d["fixed"]}
    extra = [
        {"uid": f"{t}#1", "type": t, "x": 0, "y": 0, "fixed": True}
        for t in venue if t not in have
    ]
    return {**ref, "devices": extra + list(ref["devices"]), "cables": []}


def reload_phase(page):
    page.reload(wait_until="domcontentloaded")
    page.wait_for_selector(".top", timeout=15000)


def open_or_fail(page, pid, meta):
    if not ui.open_phase(page, pid, expected_fixed=meta["venue"]):
        raise ui.DriverError(f"fase {pid} não liberada na tela de fases (XP baixo?)")


def case_sem_infra(page, cfg, pid, ref, meta):
    """Venue vazio: abre com 0 equipamentos e ainda dá para montar."""
    open_or_fail(page, pid, meta)
    n0 = len(ui.bench_uids(page))
    mapping, stats = modes.mount_reference(page, cfg, pid, ref_subset(ref, loose=2, include_fixed=False))
    n1 = len(ui.bench_uids(page))
    ok = n0 == 0 and stats["added"] == 2 and stats["reused"] == 0 and n1 == 2 and len(mapping) == 2
    return ok, {"devicesAfterOpen": n0, "added": stats["added"], "reused": stats["reused"], "devicesAfterMount": n1}


def case_so_tomada(page, cfg, pid, ref, meta):
    """Fixo do venue fora da referência não vira 'novo' no arrasto seguinte."""
    open_or_fail(page, pid, meta)
    venue_uids = [u for u in ui.bench_uids(page) if type_of(u) in meta["venue"]]
    sub = with_venue(ref_subset(ref, loose=3, include_fixed=False), meta["venue"])
    mapping, stats = modes.mount_reference(page, cfg, pid, sub)
    fixed_ref = next(d for d in sub["devices"] if d["fixed"])
    ok = (
        len(venue_uids) == 1
        and mapping.get(fixed_ref["uid"]) == venue_uids[0]
        and stats["added"] == 3
        and stats["reused"] == 1
        and len(ui.bench_uids(page)) == 4
    )
    return ok, {"venueUids": venue_uids, "fixedMapped": mapping.get(fixed_ref["uid"]),
                "added": stats["added"], "reused": stats["reused"]}


def case_so_internet(page, cfg, pid, ref, meta):
    """Fixo da internet associado ao uid real e reusado pela referência."""
    open_or_fail(page, pid, meta)
    venue_uids = [u for u in ui.bench_uids(page) if type_of(u) in meta["venue"]]
    sub = ref_subset(ref, loose=2, include_fixed=True)
    mapping, stats = modes.mount_reference(page, cfg, pid, sub)
    fixed = [d for d in sub["devices"] if d["fixed"]]
    ok = (
        len(venue_uids) == 1 and len(fixed) == 1
        and mapping.get(fixed[0]["uid"]) == venue_uids[0]
        and stats["reused"] == 1 and stats["added"] == 2
    )
    return ok, {"venueUids": venue_uids, "fixedMapped": mapping.get(fixed[0]["uid"]) if fixed else None,
                "added": stats["added"], "reused": stats["reused"]}


def case_infra_completa(page, cfg, pid, ref, meta):
    """Dois fixos do venue mapeados para os uids reais, sem comprar duplicado."""
    open_or_fail(page, pid, meta)
    dom = ui.bench_uids(page)
    # Item comprado que só existe no apêndice de catálogo da C31 na versão
    # limpa: prova que o custo usa a mesma construção de catálogo do jogo.
    loose = next(
        (d for d in ref["devices"] if not d["fixed"] and d["type"] == "switch-rede-poe-8"),
        next(d for d in ref["devices"] if not d["fixed"]),
    )
    sub = {**ref, "devices": [dict(d) for d in ref["devices"] if d["fixed"]] + [dict(loose)], "cables": []}
    mapping, stats = modes.mount_reference(page, cfg, pid, sub)
    fixed = [d for d in sub["devices"] if d["fixed"]]
    # O custo usa o catálogo construído como o jogo constrói (briefings.js ->
    # campaign-catalog-c31.js): na versão sem o apêndice no equipment.js base,
    # uma lista manual quebraria aqui no switch PoE.
    bill = modes.bench_bill(cfg.root, ui.state(page, pid), cfg.out, pid)
    ok = (
        len(dom) == 2
        and {type_of(u) for u in dom} == set(meta["venue"])
        and all(mapping.get(d["uid"]) in dom for d in fixed)
        and len({mapping[d["uid"]] for d in fixed}) == len(fixed)
        and stats["reused"] == len(fixed) and stats["added"] == 1
        and bill.get("items") == 1 and bill.get("gear", 0) > 0
    )
    return ok, {"dom": dom, "mapped": {d["type"]: mapping.get(d["uid"]) for d in fixed},
                "added": stats["added"], "reused": stats["reused"], "bill": bill}


def case_reload_vazio(page, cfg, pid, ref, meta):
    """Reload com bancada vazia: prontidão não exige card e a montagem continua."""
    open_or_fail(page, pid, meta)
    n0 = len(ui.bench_uids(page))
    reload_phase(page)
    open_or_fail(page, pid, meta)
    n1 = len(ui.bench_uids(page))
    _, stats = modes.mount_reference(page, cfg, pid, ref_subset(ref, loose=1, include_fixed=False))
    n2 = len(ui.bench_uids(page))
    ok = n0 == 0 and n1 == 0 and stats["added"] == 1 and n2 == 1
    return ok, {"before": n0, "afterReload": n1, "afterMount": n2}


def case_reload_parcial(page, cfg, pid, ref, meta):
    """Reload parcial: reusa o que já foi comprado e compra só o que falta."""
    open_or_fail(page, pid, meta)
    sub = with_venue(ref_subset(ref, loose=2, include_fixed=False), meta["venue"])
    mapping1, stats1 = modes.mount_reference(page, cfg, pid, sub)
    n1 = len(ui.bench_uids(page))
    reload_phase(page)
    open_or_fail(page, pid, meta)
    n2 = len(ui.bench_uids(page))
    mapping2, stats2 = modes.mount_reference(page, cfg, pid, sub)
    n3 = len(ui.bench_uids(page))
    ok = (
        stats1["added"] == 2 and stats1["reused"] == 1 and n1 == 3
        and n2 == 3 and stats2["added"] == 0 and stats2["reused"] == 3
        and n3 == 3 and mapping1 == mapping2
    )
    return ok, {"first": stats1, "afterReload": n2, "second": stats2, "final": n3,
                "sameMapping": mapping1 == mapping2}


CASE_FN = {
    "sem-infra": case_sem_infra,
    "so-tomada": case_so_tomada,
    "so-internet": case_so_internet,
    "infra-completa": case_infra_completa,
    "reload-vazio": case_reload_vazio,
    "reload-parcial": case_reload_parcial,
}


def run_cases(browser, cfg, names, qa):
    results = []
    for name in names:
        pid = CASES[name]
        errors = []
        ctx, page = ui.open_context(browser, cfg.base, "A", cfg.xp, errors)
        try:
            ref = qa.read_phase_data(cfg.root, pid)
            meta = modes.score_meta(cfg.root, pid)
            ok, detail = CASE_FN[name](page, cfg, pid, ref, meta)
        except (qa.QAError, ui.DriverError) as exc:
            ok, detail = False, {"error": str(exc)}
            try:
                page.screenshot(path=str(Path(cfg.out) / f"driver-{name}-falha.png"))
            except Exception:
                pass
        finally:
            ctx.close()
        if errors:
            detail = {**detail, "pageErrors": errors[:3]}
        results.append({"case": name, "phase": pid, "ok": bool(ok), "detail": detail})
        print(f"   {'PASS' if ok else 'FAIL'} {name} ({pid}) {json.dumps(detail, ensure_ascii=False)[:220]}", flush=True)
    return results


def main(argv=None):
    ap = argparse.ArgumentParser(description="Casos de teste do driver da campanha (Playwright real).")
    ap.add_argument("--root", default=str(runner.ROOT_DEFAULT), help="raiz do jogo")
    ap.add_argument("--port", type=int, default=runner.DEFAULT_PORT + 100, help="porta do servidor estático")
    ap.add_argument("--xp", type=int, default=None,
                    help="XP da carreira (padrão: o mínimo que libera os casos escolhidos)")
    ap.add_argument("--out", default=None, help="pasta de saída (fora do Git)")
    ap.add_argument("--cases", nargs="+", default=ORDER, choices=ORDER, help="casos a rodar")
    ap.add_argument("--headed", action="store_true")
    ap.add_argument("--no-serve", action="store_true")
    args = ap.parse_args(argv)

    root = Path(args.root).resolve()
    if not (root / "index.html").is_file():
        raise SystemExit(f"--root não parece a raiz do jogo (sem index.html): {root}")
    out = Path(args.out or (Path(tempfile.gettempdir()) / "onair-qa-campaign")).resolve()
    out.mkdir(parents=True, exist_ok=True)
    xp = args.xp if args.xp is not None else runner.resolve_xp([CASES[n] for n in args.cases], root)
    qa = runner.load_qa_phase(root)
    cfg = runner.Config(
        root=root, port=args.port, xp=xp, out=out, headed=args.headed,
        base=f"http://127.0.0.1:{args.port}/", qa=qa,
    )
    print(f"driver: {root} em {cfg.base}", flush=True)
    with runner.StaticServer(root, args.port, start=not args.no_serve):
        with qa.sync_playwright() as pw:
            browser = pw.chromium.launch(headless=not args.headed)
            try:
                results = run_cases(browser, cfg, args.cases, qa)
            finally:
                browser.close()
    path = out / "driver-cases.json"
    path.write_text(json.dumps(results, ensure_ascii=False, indent=2), encoding="utf-8")
    failed = [r["case"] for r in results if not r["ok"]]
    print(f"\ndriver: {len(results) - len(failed)}/{len(results)} PASS | JSON: {path}")
    return 0 if not failed else 1


if __name__ == "__main__":
    sys.exit(main())
