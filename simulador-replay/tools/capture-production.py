"""QA visual da página de produção integrada (Playwright + Chromium)."""
import json
from pathlib import Path

from playwright.sync_api import sync_playwright

BASE = "http://127.0.0.1:8199/simulador-replay/producao.html?scenario=long-goal&seed=producao-qa"
OUT = Path(__file__).resolve().parent.parent / "evidencias"
OUT.mkdir(parents=True, exist_ok=True)


def shot(page, name):
    path = OUT / name
    page.screenshot(path=str(path))
    print(f"CAPTURA {path.name} {path.stat().st_size} bytes")


def main():
    report = {"console_errors": [], "page_errors": []}
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True, args=["--disable-gpu"])
        page = browser.new_page(viewport={"width": 1920, "height": 1080})
        page.on("console", lambda m: report["console_errors"].append(m.text) if m.type == "error" else None)
        page.on("pageerror", lambda e: report["page_errors"].append(str(e)))
        page.goto(BASE, wait_until="networkidle")
        page.wait_for_function("() => window.OnAirProduction && window.OnAirProduction.match.bus.byType('GOAL').length > 0", timeout=60000)

        page.locator("#btnPrepA").click()
        page.locator("#btnSlow").click()
        page.locator("#btnPlayReplay").click()
        page.wait_for_timeout(600)
        shot(page, "09-producao-replay-no-ar.png")
        report["replay_no_ar"] = page.evaluate("() => ({switcher: OnAirProduction.switcher.status(), replay: OnAirProduction.engine.get('A')})")

        page.locator("#btnDsk").click()
        page.wait_for_timeout(200)
        shot(page, "10-producao-gc-dsk.png")

        page.locator("#btnStreamStart").click()
        page.wait_for_timeout(300)
        page.locator('[data-fault="internet"]').click()
        page.wait_for_timeout(200)
        shot(page, "11-producao-falha-internet.png")
        report["falha"] = page.evaluate("() => OnAirProduction.streaming.status()")

        page.locator("#btnRecover").click()
        # Exercita os critérios do nível 6 pela interface real.
        page.locator("#btnPrepB").click()
        page.locator('[data-gc="blue:1"]').click()
        page.locator("#btnLast10").click()
        page.locator("#btnLast10").click()
        page.locator("#btnFrameBack").click()
        page.locator("#btnFrameFwd").click()
        page.locator("#btnCam2").click()
        page.locator("#btnCut").click()
        page.locator("#directorInput").fill("prepara o gol")
        page.locator("#btnDirector").click()
        page.locator("#directorInput").fill("volta ao vivo")
        page.locator("#btnDirector").click()
        page.locator("#levelSelect").select_option("6")
        page.locator("#btnEvaluate").click()
        page.wait_for_timeout(200)
        shot(page, "12-producao-recuperada-e-avaliada.png")
        report["recuperado"] = page.evaluate("() => OnAirProduction.streaming.status().isDelivering")
        report["avaliacao"] = page.locator("#evalResult").inner_text()
        report["perf"] = page.locator("#perfText").inner_text()

        page.set_viewport_size({"width": 1366, "height": 768})
        page.wait_for_timeout(300)
        shot(page, "13-producao-1366x768.png")
        browser.close()

    (OUT / "qa-producao.json").write_text(json.dumps(report, indent=2, ensure_ascii=False), encoding="utf-8")
    print("ERROS:", report["console_errors"], report["page_errors"])
    print("AVALIAÇÃO:", report["avaliacao"].splitlines()[0])
    print("PERF:", report["perf"])


if __name__ == "__main__":
    main()
