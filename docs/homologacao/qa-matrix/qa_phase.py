#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Executor reutilizável de homologação funcional do OnAirSimulator.

Joga uma fase usando SÓ a interface real (Playwright/Chromium):
  1. abre o jogo com localStorage limpo e carreira alta (xp, padrão 9000);
  2. escolhe a fase pelo card da tela de fases (clique real) e inicia o briefing;
  3. lê a solução de referência via `node --input-type=module` (URL file:///);
  4. adiciona cada equipamento da referência pelo catálogo (aba Equipe p/ pessoa);
  5. liga cada cabo da referência arrastando entre as portas (ou clique-arrastar
     quando as pontas não cabem juntas na tela), confirmando pelo save;
  6. confere o checklist, clica em Testar e registra resultado e estrelas.

Uso:
  python qa_phase.py [--root REPO] [--port 8807] [--xp 9000] [--out DIR]
                     [--headed] fase1 [fase2 ...]

Exemplo:
  python qa_phase.py --root D:\\DRIVE\\IA\\antigravity\\OnAir\\OnAirSimulator-campaign
                     f2-podcast c5-podcast-plateia c20-aula-remota

Pré-requisitos: servidor estático na raiz do repositório
  python -m http.server 8807 --bind 127.0.0.1
Node 18+ e Playwright/Chromium instalados. Não edita nada do jogo: só lê os
dados pelo node e opera a UI no navegador.
"""
import argparse
import json
import subprocess
import sys
from pathlib import Path

try:
    from playwright.sync_api import sync_playwright
except ImportError:  # pragma: no cover
    sys.exit("Playwright não instalado: pip install playwright && playwright install chromium")

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")

DEFAULT_XP = 9000
VIEW = {"width": 1440, "height": 900}


class QAError(RuntimeError):
    pass


def say(msg=""):
    print(msg, flush=True)


def module_uri(root, rel):
    return Path(root, rel).resolve().as_uri()


def read_phase_data(root, pid):
    """Solução de referência da fase + metadados do catálogo (via node)."""
    js = (
        f"import {{ REFERENCES }} from {json.dumps(module_uri(root, 'src/data/solutions.js'))};"
        f"import {{ CATALOG }} from {json.dumps(module_uri(root, 'src/data/equipment.js'))};"
        f"const r = REFERENCES[{json.dumps(pid)}];"
        "if (!r) throw new Error('fase sem solução de referência');"
        "const out = r();"
        "out.devices = out.devices.map(d => ({ ...d, kind: CATALOG[d.type]?.kind || 'equipment', fixed: !!CATALOG[d.type]?.fixed }));"
        "console.log(JSON.stringify(out));"
    )
    raw = subprocess.check_output(
        ["node", "--input-type=module", "-e", js], text=True, encoding="utf-8"
    )
    return json.loads(raw)


def type_of(uid):
    return uid.rsplit("#", 1)[0]


def bench_uids(page):
    return page.eval_on_selector_all(".dev", "els => els.map(e => e.dataset.uid)")


def toast(page):
    try:
        return page.locator("#tMsg").inner_text(timeout=400)
    except Exception:
        return ""


def cable_count(page, pid):
    return page.evaluate(
        "k => { const raw = localStorage.getItem(k); return raw ? JSON.parse(raw).state.cables.length : 0 }",
        f"onair-bancada-{pid}",
    )


def mistakes_count(page, pid):
    return page.evaluate(
        "k => { const raw = localStorage.getItem(k); return raw ? (JSON.parse(raw).state.mistakes || 0) : 0 }",
        f"onair-bancada-{pid}",
    )


def open_game(browser, base, xp, console_errors):
    ctx = browser.new_context(viewport=VIEW)
    # localStorage limpo + carreira alta ANTES de qualquer script do jogo.
    ctx.add_init_script(
        "localStorage.clear();"
        "localStorage.setItem('onair-carreira-v1', JSON.stringify({version: 1, xp: %d, money: 0, phases: {}}));"
        % xp
    )
    page = ctx.new_page()
    page.on("pageerror", lambda e: console_errors.append(f"pageerror: {e}"))
    page.on(
        "console",
        lambda m: m.type == "error" and console_errors.append(f"console: {m.text}"),
    )
    page.goto(base, wait_until="domcontentloaded")
    page.wait_for_selector(".top", timeout=15000)
    return ctx, page


def open_phase(page, pid):
    """Seleciona a fase pelo card na tela de fases e inicia o briefing."""
    if page.locator("#fases.show").count() == 0:
        page.locator("#bFases").click()
    page.wait_for_selector("#fases.show", timeout=10000)
    card = page.locator(f'#fasesBody [data-play="{pid}"]')
    if card.count() == 0:
        raise QAError(f"a fase {pid} não está liberada na tela de fases (carreira baixa?)")
    card.scroll_into_view_if_needed()
    card.click()
    page.wait_for_selector("#brief.show", timeout=10000)
    page.locator("#bStart").click()
    page.wait_for_selector(".dev", timeout=10000)
    page.wait_for_timeout(150)


def cat_item(page, typ):
    """Deixa o item do catálogo visível (aba certa, departamento aberto) e o devolve."""
    sel = f'#cat [data-add="{typ}"]'
    if page.locator(sel).count() == 0:
        other = page.locator('#catTabs [aria-selected="false"]')
        if other.count() == 0:
            raise QAError(f'equipamento "{typ}" não encontrado no catálogo')
        other.click()  # aba Equipe para pessoa, ou volta para Equipamentos
        page.wait_for_timeout(60)
    it = page.locator(sel)
    if it.count() == 0:
        raise QAError(f'equipamento "{typ}" não encontrado no catálogo')
    if not it.is_visible():
        dept = it.evaluate("el => el.closest('[data-dept]').dataset.dept")
        chip = page.locator(f'#cat [data-chip="{dept}"]')
        if chip.count():
            chip.click()
        else:
            page.locator(f'#cat details[data-dept="{dept}"] > summary').click()
        page.wait_for_timeout(60)
    return it


def add_device(page, typ):
    """Adiciona um equipamento pelo catálogo e devolve o uid criado."""
    before = set(bench_uids(page))
    cat_item(page, typ).click()
    page.wait_for_timeout(80)
    new = [u for u in bench_uids(page) if u not in before]
    if len(new) != 1:
        raise QAError(f'não consegui adicionar "{typ}" pelo catálogo (novos: {new})')
    return new[0]


def build_mapping(page, ref, log):
    """Mapeia uid da referência -> uid real da bancada.

    Equipamentos do local já vêm fixos na bancada (casa por tipo, em ordem);
    os demais são adicionados pelo catálogo, na ordem da referência.
    """
    by_type = {}
    for u in bench_uids(page):
        by_type.setdefault(type_of(u), []).append(u)
    mapping, used, added = {}, set(), 0
    for d in ref["devices"]:
        typ = d["type"]
        if d["fixed"]:
            cand = next((u for u in by_type.get(typ, []) if u not in used), None)
            if cand is None:
                raise QAError(f'equipamento do local "{typ}" da referência não está na bancada')
            mapping[d["uid"]] = cand
            used.add(cand)
        else:
            uid = add_device(page, typ)
            mapping[d["uid"]] = uid
            added += 1
            log(f"   + {typ:24s} -> {uid}")
    return mapping, added


def port_dot(page, uid, port):
    return page.locator(f'.port[data-uid="{uid}"][data-port="{port}"] i')


def dot_center(loc):
    box = loc.bounding_box()
    if not box:
        return None
    return box["x"] + box["width"] / 2, box["y"] + box["height"] / 2


def inside_stage(page, pt):
    box = page.locator("#stage").bounding_box()
    if not box or not pt:
        return False
    return (
        box["x"] <= pt[0] <= box["x"] + box["width"]
        and box["y"] <= pt[1] <= box["y"] + box["height"]
    )


def connect_cable(page, pid, src, dst):
    """Liga duas portas pela UI e confirma pelo save em localStorage."""
    a_loc = port_dot(page, *src)
    b_loc = port_dot(page, *dst)
    if a_loc.count() == 0:
        raise QAError(f"porta de saída não existe: {src[0]} / {src[1]}")
    if b_loc.count() == 0:
        raise QAError(f"porta de entrada não existe: {dst[0]} / {dst[1]}")
    a_loc.scroll_into_view_if_needed()
    page.wait_for_timeout(40)
    a = dot_center(a_loc)
    b = dot_center(b_loc)  # sem rolar: só aproveita se já estiver na tela
    n0 = cable_count(page, pid)
    if a and b and inside_stage(page, a) and inside_stage(page, b):
        # as duas pontas cabem juntas na tela: arrasto de verdade
        page.mouse.move(*a)
        page.mouse.down()
        page.mouse.move((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, steps=6)
        page.mouse.move(*b, steps=8)
        page.mouse.up()
    else:
        # pontas longe: seleciona a origem, rola até o destino e clica nele
        a_loc.click()
        page.wait_for_selector(".port.sel", timeout=3000)
        b_loc.scroll_into_view_if_needed()
        page.wait_for_timeout(40)
        b_loc.click()
    page.wait_for_timeout(120)
    n1 = cable_count(page, pid)
    if n1 != n0 + 1:
        raise QAError(
            f"cabo não entrou: {src[0]}:{src[1]} -> {dst[0]}:{dst[1]} "
            f"(cabos {n0} -> {n1}; aviso: {toast(page)!r})"
        )


def read_checklist(page):
    return page.eval_on_selector_all(
        "#reqs li",
        "els => els.map(e => ({ok: e.classList.contains('ok'), "
        "text: e.innerText.replace(/\\s+/g, ' ').trim()}))",
    )


def run_test(page, shot_path):
    page.locator("#bTest").click()
    page.wait_for_selector("#result.show", timeout=15000)
    page.wait_for_timeout(400)
    body = page.locator("#resBody").inner_text()
    stars_el = page.locator("#resBody .stars")
    stars = stars_el.get_attribute("aria-label") if stars_el.count() else ""
    if shot_path:
        page.screenshot(path=str(shot_path))
    return body, (stars or "")


def run_phase(browser, args, pid):
    say(f"\n=== {pid} ===")
    errors = []
    out_dir = Path(args.out)
    out_dir.mkdir(parents=True, exist_ok=True)
    ctx, page = open_game(browser, args.base, args.xp, errors)
    res = {
        "phase": pid, "ok": False, "added": 0, "devices": 0, "cables": 0,
        "cablesRef": 0, "checklist": "", "fails": [], "stars": "",
        "result": "", "mistakes": 0, "errors": errors,
    }
    try:
        open_phase(page, pid)
        ref = read_phase_data(args.root, pid)
        say(f"   referência: {len(ref['devices'])} equipamentos, {len(ref['cables'])} cabos")
        mapping, added = build_mapping(page, ref, say)
        page.wait_for_timeout(300)
        res["added"] = added
        res["devices"] = len(bench_uids(page))
        res["cablesRef"] = len(ref["cables"])
        for i, c in enumerate(ref["cables"], 1):
            src = (mapping[c["from"]["uid"]], c["from"]["port"])
            dst = (mapping[c["to"]["uid"]], c["to"]["port"])
            try:
                connect_cable(page, pid, src, dst)
            except QAError as e:
                raise QAError(f"cabo {i}/{len(ref['cables'])} ({c['type']}): {e}") from e
            res["cables"] += 1
            if i % 10 == 0:
                say(f"   cabos: {i}/{len(ref['cables'])}")
        reqs = read_checklist(page)
        res["checklist"] = f"{sum(1 for r in reqs if r['ok'])}/{len(reqs)}"
        res["fails"] = [r["text"] for r in reqs if not r["ok"]]
        body, stars = run_test(page, out_dir / f"{pid}.png")
        res["stars"] = stars
        res["result"] = " ".join(body.split())[:400]
        res["mistakes"] = mistakes_count(page, pid)
        res["ok"] = not res["fails"] and bool(stars)
    except QAError as e:
        res["error"] = str(e)
        say(f"   FALHA: {e}")
        try:
            page.screenshot(path=str(out_dir / f"{pid}-falha.png"))
        except Exception:
            pass
    finally:
        ctx.close()
    status = "OK   " if res["ok"] else "FALHA"
    say(
        f"   {status} equipamentos={res['devices']} (catálogo={res['added']}) "
        f"cabos={res['cables']}/{res['cablesRef']} checklist={res['checklist'] or '-'} "
        f"estrelas={res['stars'] or '-'}"
    )
    if res.get("error"):
        say(f"   erro: {res['error']}")
    if errors:
        say(f"   erros de console: {errors[:3]}")
    return res


def main():
    ap = argparse.ArgumentParser(description="QA funcional de fases do OnAirSimulator pela UI real.")
    ap.add_argument("phases", nargs="+", help="ids das fases (ex. f2-podcast c5-podcast-plateia)")
    ap.add_argument("--root", default=".", help="raiz do repositório do jogo")
    ap.add_argument("--port", type=int, default=8807)
    ap.add_argument("--xp", type=int, default=DEFAULT_XP, help="xp da carreira inicial")
    ap.add_argument("--out", default=None, help="pasta de screenshots/resultado")
    ap.add_argument("--headed", action="store_true")
    args = ap.parse_args()
    args.root = str(Path(args.root).resolve())
    args.base = f"http://localhost:{args.port}/"
    args.out = args.out or str(Path(__file__).resolve().parent / "out")

    with sync_playwright() as pw:
        browser = pw.chromium.launch(headless=not args.headed)
        results = [run_phase(browser, args, pid) for pid in args.phases]
        browser.close()

    say("\n| fase | status | equipamentos | cabos | checklist | estrelas |")
    say("|---|---|---|---|---|---|")
    for r in results:
        say(
            f"| {r['phase']} | {'OK' if r['ok'] else 'FALHA'} | {r['devices']} "
            f"(catálogo {r['added']}) | {r['cables']}/{r['cablesRef']} | "
            f"{r['checklist'] or '-'} | {r['stars'] or '-'} |"
        )
    out = Path(args.out)
    out.mkdir(parents=True, exist_ok=True)
    (out / "qa-matrix-result.json").write_text(
        json.dumps(results, ensure_ascii=False, indent=2), encoding="utf-8"
    )
    say(f"\nresultado: {(out / 'qa-matrix-result.json').resolve()}")
    return 0 if all(r["ok"] for r in results) else 1


if __name__ == "__main__":
    sys.exit(main())
