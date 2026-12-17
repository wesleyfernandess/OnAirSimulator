# Diagnóstico somente-leitura (não edita o jogo).
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

BASE = "http://localhost:8813/"
OUT = Path(__file__).resolve().parent / "out"
OUT.mkdir(parents=True, exist_ok=True)

logs = []

def log(msg):
    logs.append(str(msg))
    print(msg, flush=True)

def diag_phase(page, pid):
    log(f"\n--- {pid} ---")
    try:
        if page.locator("#fases.show").count() == 0:
            page.locator("#bFases").click()
        page.wait_for_selector("#fases.show", timeout=15000)
    except Exception as e:
        log(f"FALHA ao abrir tela de fases: {type(e).__name__}: {e}")
        page.screenshot(path=str(OUT / f"diag-{pid}-fases.png"))
        return
    card = page.locator(f'#fasesBody [data-play="{pid}"]')
    log(f"card count={card.count()}")
    if card.count() == 0:
        page.screenshot(path=str(OUT / f"diag-{pid}-semcard.png"))
        return
    card.scroll_into_view_if_needed()
    card.click()
    try:
        page.wait_for_selector("#brief.show", timeout=15000)
    except Exception as e:
        log(f"FALHA briefing: {type(e).__name__}: {e}")
        page.screenshot(path=str(OUT / f"diag-{pid}-brief.png"))
        return
    log("briefing: " + " ".join(page.locator("#brief").inner_text().split())[:300])
    page.locator("#bStart").click()
    try:
        page.wait_for_selector(".dev", timeout=15000)
        devs = page.eval_on_selector_all(".dev", "els => els.map(e => e.dataset.uid)")
        log(f"OK: .dev apareceu ({len(devs)}): {devs}")
    except Exception as e:
        devs = page.eval_on_selector_all(".dev", "els => els.map(e => e.dataset.uid)")
        log(f"FALHA: .dev não apareceu em 15s ({type(e).__name__}); devs={devs}")
        try:
            log("stage texto: " + " ".join(page.locator("#stage").inner_text().split())[:500])
        except Exception:
            pass
        page.screenshot(path=str(OUT / f"diag-{pid}-bancada.png"))
        return
    page.screenshot(path=str(OUT / f"diag-{pid}-ok.png"))
    page.locator("#bFases").click()
    page.wait_for_timeout(300)

with sync_playwright() as pw:
    browser = pw.chromium.launch(headless=True)
    ctx = browser.new_context(viewport={"width": 1440, "height": 900})
    ctx.add_init_script(
        "localStorage.clear();"
        "localStorage.setItem('onair-carreira-v1', JSON.stringify({version: 1, xp: 13000, money: 0, phases: {}}));"
    )
    page = ctx.new_page()
    page.on("console", lambda m: log(f"console[{m.type}]: {m.text}"))
    page.on("pageerror", lambda e: log(f"pageerror: {e}"))
    page.goto(BASE, wait_until="domcontentloaded")
    page.wait_for_selector(".top", timeout=30000)
    log("jogo carregado")
    for pid in (sys.argv[1:] or ["c17-casamento-externo"]):
        diag_phase(page, pid)
    ctx.close()
    browser.close()

(OUT / "diag.log").write_text("\n".join(logs), encoding="utf-8")
