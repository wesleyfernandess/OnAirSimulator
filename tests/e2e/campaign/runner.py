#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Executor versionável da matriz de homologação do OnAirSimulator.

Reaproveita as primitivas reais de docs/homologacao/qa-matrix/qa_phase.py
(Playwright/Chromium, catálogo, cabos, checklist) e acrescenta:
  - seleção: --phases / --range / --all (a matriz positiva vem de phase_matrix.py);
  - modos dos casos positivos: --mode A|B|C (modes.py) - A isolado com pontuação
    exata, B jogador real sem injeção de XP/dinheiro, C resistência (erros,
    reload, repetição);
  - variantes negativas: --negative [--variants E F G O] (negative_cases.py);
  - retomada: --resume / --retry-failed (checkpoint em JSON);
  - relatórios JSON + HTML simples e screenshots por caso.

As SAÍDAS vão para --out (padrão: %TEMP%/onair-qa-campaign, fora do Git).
Nenhum script depende de %TEMP%: a raiz do jogo e o executor base são achados
a partir do próprio arquivo.

Uso:
  python tests/e2e/campaign/runner.py --phases f1-forum
  python tests/e2e/campaign/runner.py --range f2-podcast f5-show
  python tests/e2e/campaign/runner.py --all --resume
  python tests/e2e/campaign/runner.py --phases f1-forum --negative
  python tests/e2e/campaign/runner.py --report-only resultado.json --out DIR
"""
from __future__ import annotations

import argparse
import html
import importlib.util
import json
import socket
import subprocess
import sys
import tempfile
import time
from dataclasses import dataclass
from datetime import datetime, timezone
from pathlib import Path
from types import SimpleNamespace

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")

HERE = Path(__file__).resolve().parent
if str(HERE) not in sys.path:
    sys.path.insert(0, str(HERE))

ROOT_DEFAULT = HERE.parents[2]  # tests/e2e/campaign -> raiz do repositório
DEFAULT_PORT = 8807
DEFAULT_XP = 9000
RESULT_NAME = "campaign-result.json"
HTML_NAME = "campaign-report.html"
TOOL = "onair-campaign-qa"
VERSION = 1
VARIANTS_DEFAULT = ["E", "F", "G", "O"]


def say(msg=""):
    print(msg, flush=True)


def now_iso():
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


def default_out():
    """Saída padrão fora do Git. Só a SAÍDA usa %TEMP%; os scripts não."""
    return Path(tempfile.gettempdir()) / "onair-qa-campaign"


def git_commit(root):
    try:
        return subprocess.check_output(
            ["git", "-C", str(root), "rev-parse", "HEAD"],
            text=True, stderr=subprocess.DEVNULL,
        ).strip()
    except Exception:
        return None


def load_qa_phase(root):
    """Carrega docs/homologacao/qa-matrix/qa_phase.py como módulo (reuso real)."""
    path = Path(root) / "docs" / "homologacao" / "qa-matrix" / "qa_phase.py"
    if not path.is_file():
        raise SystemExit(f"executor base não encontrado: {path}")
    spec = importlib.util.spec_from_file_location("onair_qa_phase", path)
    mod = importlib.util.module_from_spec(spec)
    sys.modules[spec.name] = mod
    spec.loader.exec_module(mod)
    return mod


def port_open(port, host="127.0.0.1"):
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        s.settimeout(0.5)
        return s.connect_ex((host, int(port))) == 0


class StaticServer:
    """Usa o servidor já aberto na porta ou sobe `python -m http.server` na raiz."""

    def __init__(self, root, port, start=True):
        self.root, self.port, self.start = Path(root), int(port), start
        self.proc = None

    def __enter__(self):
        if port_open(self.port):
            say(f"servidor: usando o que já está na porta {self.port}")
            return self
        if not self.start:
            raise SystemExit(f"porta {self.port} fechada e --no-serve foi dado")
        self.proc = subprocess.Popen(
            [sys.executable, "-m", "http.server", str(self.port), "--bind", "127.0.0.1"],
            cwd=str(self.root), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
        )
        for _ in range(100):
            if port_open(self.port):
                say(f"servidor: {self.root} em http://127.0.0.1:{self.port}/")
                return self
            if self.proc.poll() is not None:
                break
            time.sleep(0.1)
        self.__exit__(None, None, None)
        raise SystemExit(f"não subiu o servidor estático na porta {self.port}")

    def __exit__(self, *exc):
        if self.proc and self.proc.poll() is None:
            self.proc.terminate()
            try:
                self.proc.wait(timeout=5)
            except subprocess.TimeoutExpired:
                self.proc.kill()
        self.proc = None
        return False


@dataclass(frozen=True)
class Case:
    phase: str
    variant: str = "P"  # P = positivo; E/F/G/O = negativo

    def key(self):
        return self.phase if self.variant == "P" else f"{self.phase}#{self.variant}"


@dataclass
class Config:
    root: Path
    port: int
    xp: int
    out: Path
    headed: bool
    base: str
    qa: object

    @property
    def qa_args(self):
        return SimpleNamespace(
            root=str(self.root), base=self.base, xp=self.xp, out=str(self.out)
        )


# ---------------------------------------------------------------- matriz/seleção
_MATRIX_CACHE = {}


def matrix(root):
    """Metadados das fases lidos do jogo (cache por processo)."""
    key = str(Path(root).resolve())
    if key not in _MATRIX_CACHE:
        import phase_matrix

        _MATRIX_CACHE[key] = phase_matrix.load(Path(key))
    return _MATRIX_CACHE[key]


def match_phase(token, ids):
    if token in ids:
        return token
    if str(token).isdigit():
        i = int(token) - 1
        if 0 <= i < len(ids):
            return ids[i]
        raise SystemExit(f"índice fora da matriz: {token} (1..{len(ids)})")
    hits = [x for x in ids if x.startswith(token)]
    if len(hits) == 1:
        return hits[0]
    if not hits:
        raise SystemExit(f"fase não encontrada: {token}")
    raise SystemExit(f"fase ambígua: {token} -> {', '.join(hits[:8])}")


def resolve_phases(args, root):
    mx = matrix(root)
    all_ids = [p["id"] for p in mx["phases"]]
    positive = list(mx["positive"])
    if args.phases:
        out = []
        for token in args.phases:
            for part in str(token).split(","):
                part = part.strip()
                if part:
                    out.append(match_phase(part, all_ids))
        return out
    if args.range:
        start = match_phase(args.range[0], positive)
        end = match_phase(args.range[1], positive)
        i, j = positive.index(start), positive.index(end)
        return positive[min(i, j): max(i, j) + 1]
    if args.all:
        return positive
    return []


def resolve_xp(phases, root):
    """xp padrão = 9000, ou o mínimo que desbloqueia as fases escolhidas."""
    mx = matrix(root)
    by_id = {p["id"]: p for p in mx["phases"]}
    need = max(
        ((by_id[p]["minLevel"] - 1) * mx["xpPerLevel"] for p in phases if p in by_id),
        default=0,
    )
    return max(DEFAULT_XP, need)


def expand_cases(phases, negative, variants):
    if not negative:
        return [Case(pid, "P") for pid in phases]
    return [Case(pid, v) for pid in phases for v in variants]


# ---------------------------------------------------------------- resultados
def load_results(path):
    path = Path(path)
    if not path.is_file():
        return {}
    data = json.loads(path.read_text(encoding="utf-8"))
    items = data.get("results", []) if isinstance(data, dict) else data
    out = {}
    for r in items or []:
        key = r.get("key") or Case(r.get("phase", "?"), r.get("variant", "P")).key()
        r.setdefault("key", key)
        r.setdefault("variant", "P")
        r.setdefault("pass", bool(r.get("ok")))
        out[key] = r
    return out


def write_json_report(out_dir, results, meta):
    payload = {"meta": meta, "results": list(results)}
    path = Path(out_dir) / RESULT_NAME
    path.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
    return path


def _esc(value):
    return html.escape(str(value if value is not None else ""))


def _passed(r):
    return bool(r.get("pass", r.get("ok")))


def write_html(out_dir, results, meta):
    results = list(results)
    passed = sum(1 for r in results if _passed(r))
    rows = []
    for r in results:
        fails = r.get("fails") or []
        reason = r.get("error") or r.get("evidence") or "; ".join(fails) or "-"
        rows.append(
            "<tr class=\"{cls}\"><td>{phase}</td><td>{var}</td><td>{verdict}</td>"
            "<td>{check}</td><td>{stars}</td><td>{cables}/{ref}</td><td>{reason}</td></tr>".format(
                cls="pass" if _passed(r) else "fail",
                phase=_esc(r.get("phase")),
                var=_esc(r.get("variant", "P")),
                verdict="PASS" if _passed(r) else "FAIL",
                check=_esc(r.get("checklist") or "-"),
                stars=_esc(r.get("stars") or "-"),
                cables=_esc(r.get("cables", 0)),
                ref=_esc(r.get("cablesRef", 0)),
                reason=_esc(reason).replace("\n", " ")[:240],
            )
        )
    meta_rows = "".join(
        f"<li><b>{_esc(k)}</b>: {_esc(v)}</li>"
        for k, v in meta.items() if k not in {"selection"}
    )
    doc = f"""<!doctype html>
<html lang="pt-BR"><head><meta charset="utf-8">
<title>Homologação OnAirSimulator</title>
<style>
 body{{font:14px/1.45 system-ui,sans-serif;margin:24px;color:#1d2330}}
 h1{{font-size:20px}} table{{border-collapse:collapse;width:100%}}
 th,td{{border:1px solid #d7dce5;padding:6px 8px;text-align:left;vertical-align:top}}
 th{{background:#eef1f6}} tr.pass td:nth-child(3){{color:#0a7d32;font-weight:600}}
 tr.fail td:nth-child(3){{color:#b3261e;font-weight:600}}
 .meta{{list-style:none;padding:0;display:flex;flex-wrap:wrap;gap:4px 18px;color:#4a5466}}
</style></head><body>
<h1>Matriz de homologação · OnAirSimulator</h1>
<p>{passed}/{len(results)} caso(s) PASS.</p>
<ul class="meta">{meta_rows}</ul>
<table><thead><tr><th>fase</th><th>variante</th><th>veredito</th><th>checklist</th>
<th>estrelas</th><th>cabos</th><th>motivo / evidência</th></tr></thead>
<tbody>{''.join(rows)}</tbody></table>
</body></html>
"""
    path = Path(out_dir) / HTML_NAME
    path.write_text(doc, encoding="utf-8")
    return path


# ---------------------------------------------------------------- execução
def run_negative_case(browser, cfg, case, perturb):
    qa = cfg.qa
    pid, variant = case.phase, case.variant
    say(f"\n=== {pid} [{variant}] ===")
    errors = []
    out_dir = Path(cfg.out)
    out_dir.mkdir(parents=True, exist_ok=True)
    ctx, page = qa.open_game(browser, cfg.base, cfg.xp, errors)
    res = {
        "phase": pid, "variant": variant, "key": case.key(), "ok": False,
        "added": 0, "devices": 0, "cables": 0, "cablesRef": 0, "checklist": "",
        "fails": [], "stars": "", "result": "", "mistakes": 0, "errors": errors,
        "detected": False, "evidence": "", "pass": False,
    }
    hint = {}
    try:
        qa.open_phase(page, pid)
        ref = qa.read_phase_data(cfg.root, pid)
        say(f"   referência: {len(ref['devices'])} equipamentos, {len(ref['cables'])} cabos")
        mapping, added = qa.build_mapping(page, ref, say)
        page.wait_for_timeout(300)
        res["added"] = added
        res["devices"] = len(qa.bench_uids(page))
        res["cablesRef"] = len(ref["cables"])
        for i, c in enumerate(ref["cables"], 1):
            src = (mapping[c["from"]["uid"]], c["from"]["port"])
            dst = (mapping[c["to"]["uid"]], c["to"]["port"])
            qa.connect_cable(page, pid, src, dst)
            res["cables"] += 1
            if i % 10 == 0:
                say(f"   cabos: {i}/{len(ref['cables'])}")
        try:
            hint = perturb(cfg, page, pid, mapping, ref) or {}
        except Exception as e:  # a perturbação não pode derrubar o executor
            hint = {"detail": f"perturbação falhou: {e}", "overBudget": False, "error": True}
        res["evidence"] = hint.get("detail", "")
        say(f"   perturbação: {res['evidence']}")
        reqs = qa.read_checklist(page)
        res["checklist"] = f"{sum(1 for r in reqs if r['ok'])}/{len(reqs)}"
        res["fails"] = [r["text"] for r in reqs if not r["ok"]]
        body, stars = qa.run_test(page, out_dir / f"{pid}-{variant}.png")
        res["stars"] = stars
        res["result"] = " ".join(body.split())[:400]
        res["mistakes"] = qa.mistakes_count(page, pid)
        res["ok"] = not res["fails"] and bool(stars)
        if variant == "O":
            res["detected"] = bool(hint.get("overBudget")) and bool(res["fails"])
        else:
            res["detected"] = bool(res["fails"]) or not stars
        res["pass"] = bool(res["detected"]) and not res["ok"]
    except qa.QAError as e:
        res["error"] = str(e)
        res["detected"] = False
        say(f"   FALHA: {e}")
        try:
            page.screenshot(path=str(out_dir / f"{pid}-{variant}-falha.png"))
        except Exception:
            pass
    finally:
        ctx.close()
    status = "PASS" if res["pass"] else "FAIL"
    say(
        f"   {status} detectado={res['detected']} checklist={res['checklist'] or '-'} "
        f"estrelas={res['stars'] or '-'} cabos={res['cables']}/{res['cablesRef']}"
    )
    if res.get("error"):
        say(f"   erro: {res['error']}")
    return res


def run_case(browser, cfg, case, perturb=None, mode="A", positive_ids=()):
    if case.variant == "P":
        import modes

        res = modes.run_mode_case(browser, cfg, case.phase, mode, positive_ids)
        res.update(key=case.key(), variant="P", detected=None)
        res["pass"] = bool(res.get("ok"))
        return res
    if perturb is None:
        raise SystemExit(f"variante sem perturbação registrada: {case.variant}")
    return run_negative_case(browser, cfg, case, perturb)


# ---------------------------------------------------------------- CLI
def build_parser():
    ap = argparse.ArgumentParser(
        prog="runner.py",
        description="Matriz de homologação do OnAirSimulator pela UI real (executor versionável).",
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog=(
            "exemplos:\n"
            "  python runner.py --phases f1-forum\n"
            "  python runner.py --range f2-podcast f5-show\n"
            "  python runner.py --all --resume\n"
            "  python runner.py --phases f1-forum --negative --variants E O\n"
            "  python runner.py --all --retry-failed\n"
            "  python runner.py --report-only resultado.json --out DIR\n"
        ),
    )
    ap.add_argument("--root", default=str(ROOT_DEFAULT), help="raiz do repositório do jogo")
    ap.add_argument("--port", type=int, default=DEFAULT_PORT, help=f"porta do servidor estático (padrão {DEFAULT_PORT})")
    ap.add_argument("--xp", type=int, default=None,
                    help="xp inicial da carreira (padrão: 9000 ou o mínimo das fases escolhidas)")
    sel = ap.add_mutually_exclusive_group()
    sel.add_argument("--phases", nargs="+", metavar="ID", help="ids das fases (aceita prefixo único)")
    sel.add_argument("--range", nargs=2, metavar=("DE", "ATÉ"), help="intervalo fechado na ordem da matriz")
    sel.add_argument("--all", action="store_true", help="todas as fases da matriz positiva")
    ap.add_argument(
        "--mode", choices=["A", "B", "C"], default="A",
        help="modo dos casos positivos: A isolado (perfil preparado, pontuação exata), "
             "B jogador real (sem injetar XP/dinheiro; desbloqueia jogando), C resistência "
             "(erros, reload, repetição). Padrão: A",
    )
    ap.add_argument("--negative", action="store_true", help="roda variantes negativas em vez do caso positivo")
    ap.add_argument("--variants", nargs="+", default=VARIANTS_DEFAULT, metavar="V",
                    help=f"variantes negativas (padrão: {' '.join(VARIANTS_DEFAULT)})")
    ap.add_argument("--resume", action="store_true", help="mantém resultados do checkpoint e roda só o que falta")
    ap.add_argument("--retry-failed", action="store_true", help="reexecuta só casos ausentes ou que falharam")
    ap.add_argument("--out", default=None, help="pasta de saída (JSON/HTML/screenshots), fora do Git")
    ap.add_argument("--headed", action="store_true", help="Chromium com janela")
    ap.add_argument("--no-serve", action="store_true", help="não sobe servidor estático; exige porta já servindo")
    ap.add_argument("--report-only", metavar="JSON", help="regenera JSON+HTML a partir de um resultado existente")
    return ap


def report_only(args):
    src = Path(args.report_only).resolve()
    data = json.loads(src.read_text(encoding="utf-8"))
    if isinstance(data, dict):
        items, meta = data.get("results", []), dict(data.get("meta") or {})
    else:
        items, meta = data, {}
    meta.update({"tool": TOOL, "version": VERSION, "regeneratedAt": now_iso(), "source": str(src)})
    out = Path(args.out or default_out()).resolve()
    out.mkdir(parents=True, exist_ok=True)
    jpath = write_json_report(out, items, meta)
    hpath = write_html(out, items, meta)
    say(f"JSON: {jpath}\nHTML: {hpath}")
    return 0


def main(argv=None):
    args = build_parser().parse_args(argv)
    if args.report_only:
        return report_only(args)

    root = Path(args.root).resolve()
    if not (root / "index.html").is_file():
        raise SystemExit(f"--root não parece a raiz do jogo (sem index.html): {root}")

    phases = resolve_phases(args, root)
    if not phases:
        raise SystemExit("escolha as fases com --phases, --range ou --all")
    xp = args.xp if args.xp is not None else resolve_xp(phases, root)
    out = Path(args.out or default_out()).resolve()
    out.mkdir(parents=True, exist_ok=True)

    negative_cases = None
    variants = [v.upper() for v in args.variants]
    if args.negative:
        import negative_cases as _neg

        negative_cases = _neg
        unknown = [v for v in variants if v not in _neg.VARIANTS]
        if unknown:
            raise SystemExit(f"variante(s) desconhecida(s): {', '.join(unknown)} (use {' '.join(_neg.VARIANTS)})")

    qa = load_qa_phase(root)
    cfg = Config(
        root=root, port=args.port, xp=xp, out=out, headed=args.headed,
        base=f"http://127.0.0.1:{args.port}/", qa=qa,
    )
    cases = expand_cases(phases, args.negative, variants)

    merged = {}
    if args.resume or args.retry_failed:
        merged = load_results(out / RESULT_NAME)
        say(f"checkpoint: {len(merged)} resultado(s) em {out / RESULT_NAME}")

    positive_ids = list(matrix(root)["positive"])

    meta = {
        "tool": TOOL, "version": VERSION, "generatedAt": now_iso(),
        "root": str(root), "commit": git_commit(root), "port": args.port,
        "xp": xp, "headed": bool(args.headed), "negative": bool(args.negative),
        "mode": None if args.negative else args.mode,
        "variants": variants if args.negative else [],
        "selection": [c.key() for c in cases],
    }

    interrupted = False
    try:
        with StaticServer(root, args.port, start=not args.no_serve):
            with qa.sync_playwright() as pw:
                browser = pw.chromium.launch(headless=not args.headed)
                try:
                    for i, case in enumerate(cases, 1):
                        prev = merged.get(case.key())
                        if prev is not None:
                            if args.retry_failed and prev.get("pass"):
                                say(f"[{i}/{len(cases)}] {case.key()}: já passou, mantido")
                                continue
                            if args.resume and not args.retry_failed:
                                say(f"[{i}/{len(cases)}] {case.key()}: já executado, mantido")
                                continue
                        say(f"[{i}/{len(cases)}] {case.key()}")
                        perturb = negative_cases.VARIANTS[case.variant]["apply"] if negative_cases else None
                        try:
                            res = run_case(browser, cfg, case, perturb, args.mode, positive_ids)
                        except Exception as e:  # um caso ruim não derruba a matriz
                            res = {
                                "phase": case.phase, "variant": case.variant, "key": case.key(),
                                "ok": False, "pass": False, "detected": False,
                                "error": f"{type(e).__name__}: {e}",
                                "fails": [], "stars": "", "checklist": "",
                                "cables": 0, "cablesRef": 0, "errors": [],
                            }
                            say(f"   FALHA inesperada: {res['error']}")
                        res["ranAt"] = now_iso()
                        merged[case.key()] = res
                        meta["generatedAt"] = now_iso()
                        write_json_report(out, merged.values(), meta)
                finally:
                    browser.close()
    except KeyboardInterrupt:
        interrupted = True
        say("\ninterrompido: progresso salvo no checkpoint")

    meta["generatedAt"] = now_iso()
    jpath = write_json_report(out, merged.values(), meta)
    hpath = write_html(out, merged.values(), meta)

    say("\n| caso | veredito | checklist | estrelas | cabos | motivo |")
    say("|---|---|---|---|---|---|")
    for case in cases:
        r = merged.get(case.key(), {})
        reason = r.get("error") or r.get("evidence") or "; ".join(r.get("fails") or []) or "-"
        reason = str(reason).replace("|", "/").replace("\n", " ")[:120]
        say(
            f"| {case.key()} | {'PASS' if r.get('pass') else 'FAIL'} | "
            f"{r.get('checklist') or '-'} | {r.get('stars') or '-'} | "
            f"{r.get('cables', 0)}/{r.get('cablesRef', 0)} | {reason} |"
        )
    say(f"\nJSON: {jpath}\nHTML: {hpath}")

    failed = [c.key() for c in cases if not merged.get(c.key(), {}).get("pass")]
    if interrupted:
        return 130
    say(f"casos: {len(cases)} | PASS: {len(cases) - len(failed)} | FAIL: {len(failed)}")
    return 0 if not failed else 1


if __name__ == "__main__":
    sys.exit(main())
