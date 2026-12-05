"""QA visual dos adaptadores MOCK: conexão explícita e comandos sem rede real."""
import json
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

sys.stdout.reconfigure(encoding="utf-8", errors="replace")

BASE = "http://127.0.0.1:8199/simulador-replay/integracoes.html"
OUT = Path(__file__).resolve().parent.parent / "evidencias"
OUT.mkdir(parents=True, exist_ok=True)


def main():
    report = {"console_errors": [], "page_errors": []}
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True, args=["--disable-gpu"])
        page = browser.new_page(viewport={"width": 1920, "height": 1080})
        page.on("console", lambda m: report["console_errors"].append(m.text) if m.type == "error" else None)
        page.on("pageerror", lambda e: report["page_errors"].append(str(e)))
        page.goto(BASE, wait_until="networkidle")

        # Tentativa antes da conexão deve falhar por segurança.
        page.locator('#vmixCommands [data-command="GetInputs"]').click()
        report["antes_da_conexao"] = page.locator("#vmixLog").inner_text()
        assert "desconectado" in report["antes_da_conexao"].lower()
        page.screenshot(path=str(OUT / "14-integracoes-desconectado.png"))

        page.locator("#vmixConnect").click()
        page.locator('#vmixCommands [data-command="PreviewInput"]').click()
        page.locator('#vmixCommands [data-command="ActiveInput"]').click()
        page.locator('#vmixCommands [data-command="GetReplayEvents"]').click()
        page.locator("#obsConnect").click()
        page.locator('#obsCommands [data-command="GetSceneList"]').click()
        page.locator('#obsCommands [data-command="StartStreaming"]').click()
        page.locator('#commonActions button', has_text="GraphicsShow").click()
        page.wait_for_timeout(300)
        page.screenshot(path=str(OUT / "15-integracoes-mock-conectado.png"))

        report["estado"] = page.evaluate("""() => ({
            vmix: OnAirIntegrations.vmix.status(),
            obs: OnAirIntegrations.obs.status(),
            switcher: OnAirIntegrations.switcher.status(),
            streaming: OnAirIntegrations.streaming.status()
        })""")
        report["acao"] = page.locator("#actionResult").inner_text()
        page.set_viewport_size({"width": 1366, "height": 768})
        page.wait_for_timeout(300)
        page.screenshot(path=str(OUT / "16-integracoes-1366x768.png"))
        browser.close()

    (OUT / "qa-integracoes.json").write_text(json.dumps(report, indent=2, ensure_ascii=False), encoding="utf-8")
    print("ERROS:", report["console_errors"], report["page_errors"])
    print("ANTES:", report["antes_da_conexao"])
    print("PROGRAMA:", report["estado"]["switcher"]["program"])
    print("VMAX CONECTADO:", report["estado"]["vmix"]["connected"], "OBS:", report["estado"]["obs"]["connected"])


if __name__ == "__main__":
    main()
