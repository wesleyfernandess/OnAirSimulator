"""Evidência visual REAL do módulo de replay (Playwright + Chromium).

Uso: python simulador-replay/tools/capture-evidence.py
Requer servidor estático em http://127.0.0.1:8199.
"""
import json
import os
from pathlib import Path

from playwright.sync_api import sync_playwright

BASE = "http://127.0.0.1:8199/simulador-replay/index.html?scenario=long-goal&seed=evidencia-01&buffer=60"
OUT = Path(__file__).resolve().parent.parent / "evidencias"
OUT.mkdir(parents=True, exist_ok=True)


def shot(page, name):
    path = OUT / name
    page.screenshot(path=str(path))
    print(f"CAPTURA {path.name} {path.stat().st_size} bytes")


def main():
    report = {"console_errors": [], "steps": []}
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True, args=["--disable-gpu"])
        page = browser.new_page(viewport={"width": 1920, "height": 1080})
        page.on("console", lambda msg: report["console_errors"].append(msg.text) if msg.type == "error" else None)
        page.on("pageerror", lambda err: report["console_errors"].append(str(err)))
        page.goto(BASE, wait_until="networkidle")
        page.wait_for_function("() => window.OnAirReplay && window.OnAirReplay.match.bus.byType('GOAL').length > 0", timeout=60000)
        shot(page, "01-partida-e-gol.png")
        report["steps"].append(page.evaluate("() => window.OnAirReplay.engine.status()"))

        # Clique na linha do gol: prepara o replay no player selecionado.
        page.locator(".event-row").filter(has_text="Gol").first.click()
        page.locator('[data-speed="0.5"]').click()
        page.locator("#btnPlay").click()
        page.wait_for_timeout(700)
        shot(page, "02-replay-a-50-cam1.png")
        report["steps"].append(page.evaluate("() => window.OnAirReplay.engine.status()"))

        # Pausa: a troca de ângulo deve preservar exatamente o mesmo tick.
        page.locator("#btnPause").click()
        before = page.evaluate("() => ({tick: window.OnAirReplay.engine.tickFor('A'), playhead: window.OnAirReplay.engine.get('A').playhead})")
        page.locator('.cam[data-cam="cam-3"] .pick').click()
        page.wait_for_timeout(300)
        after = page.evaluate("() => ({tick: window.OnAirReplay.engine.tickFor('A'), playhead: window.OnAirReplay.engine.get('A').playhead})")
        shot(page, "03-replay-cam3-mesmo-instante.png")
        report["steps"].append({"antes": before, "depois": after})

        # Marcação dos últimos 10 s e preparação no player A.
        page.locator("#btnLast10").click()
        page.wait_for_timeout(400)
        shot(page, "04-marcacao-in-out.png")

        # Player B independente.
        page.locator(".player-head[data-player='B']").click()
        page.locator('.cam[data-cam="cam-2"] .pick').click()
        page.locator('[data-speed="0.25"]').click()
        page.locator("#btnGoIn").click()
        shot(page, "05-player-b-cam2.png")

        # Comando do diretor e retorno ao vivo.
        page.locator('[data-cmd="prepara o gol"]').click()
        page.locator("#directorInput").fill("volta ao vivo")
        page.locator("#btnDirector").click()
        page.wait_for_timeout(200)
        shot(page, "06-diretor-retorno-vivo.png")

        # Avaliação do nível 1.
        page.locator("#levelSelect").select_option("1")
        page.locator("#btnEvaluate").click()
        shot(page, "07-avaliacao-nivel1.png")
        report["avaliacao"] = page.locator("#trainingResult").inner_text()
        report["progresso"] = page.evaluate("() => JSON.parse(localStorage.getItem('onair-replay-progress-v1') || 'null')")
        report["status_final"] = page.evaluate("() => window.OnAirReplay.engine.status()")
        report["fps"] = page.locator("#perfText").inner_text()

        # Exportação de vídeo pelo próprio jogo (MediaRecorder) e playlist local.
        page.locator("#btnSavePlaylist").click()
        with page.expect_download(timeout=15000) as download_info:
            page.locator("#btnRecord").click()
            page.wait_for_timeout(1200)
            page.locator("#btnRecord").click()
        download = download_info.value
        download.save_as(str(OUT / "video-exportado-pelo-jogo.webm"))
        report["download"] = download.suggested_filename
        report["playlists_salvas"] = page.evaluate(
            "() => JSON.parse(localStorage.getItem('onair-replay-progress-v1')).playlists.length"
        )

        # Oito fontes e áudio sintético.
        page.locator("#btnCameraCount").click()
        page.wait_for_timeout(250)
        shot(page, "17-oito-cameras.png")
        report["camera_tiles"] = page.locator(".cam").count()
        page.locator("#btnAudio").click()
        report["audio_enabled"] = page.evaluate("() => window.OnAirReplay.synth.enabled")
        page.locator("#btnAudio").click()
        page.locator("#btnCameraCount").click()

        # Compatibilidade 1366x768.
        page.set_viewport_size({"width": 1366, "height": 768})
        page.wait_for_timeout(400)
        shot(page, "08-1366x768.png")
        browser.close()

    (OUT / "qa-browser.json").write_text(json.dumps(report, indent=2, ensure_ascii=False), encoding="utf-8")
    print("ERROS DE CONSOLE:", report["console_errors"])
    print("FPS/STATUS:", report["fps"])


if __name__ == "__main__":
    main()
