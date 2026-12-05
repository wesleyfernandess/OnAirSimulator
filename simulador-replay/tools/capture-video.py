"""Vídeos reais de QA: gol ao vivo e replay em quatro ângulos; produção integrada.

Playwright grava WebM. Nenhuma animação é gerada por mockup.
"""
import shutil
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = "http://127.0.0.1:8199/simulador-replay"
OUT = Path(__file__).resolve().parent.parent / "evidencias"
OUT.mkdir(parents=True, exist_ok=True)


def save_video(video, name):
    src = Path(video.path())
    dst = OUT / name
    shutil.move(str(src), str(dst))
    print(f"VÍDEO {dst.name} {dst.stat().st_size} bytes")


def replay_video(browser):
    ctx = browser.new_context(viewport={"width": 1280, "height": 720}, record_video_dir=str(OUT))
    page = ctx.new_page()
    page.goto(f"{ROOT}/index.html?scenario=long-goal&seed=video-qa&buffer=60", wait_until="networkidle")
    page.wait_for_function("() => window.OnAirReplay && window.OnAirReplay.match.bus.byType('GOAL').length > 0", timeout=60000)
    page.wait_for_timeout(1200)  # gol ao vivo, partida continua
    page.locator(".event-row").filter(has_text="Gol").first.click()
    page.locator('[data-speed="0.5"]').click()
    page.locator("#btnPlay").click()
    page.wait_for_timeout(1500)
    page.locator("#btnPause").click()
    for cam in ["cam-2", "cam-3", "cam-4"]:
        page.locator(f'.cam[data-cam="{cam}"] .pick').click()
        page.wait_for_timeout(900)
    page.locator('[data-speed="1"]').click()
    page.locator("#btnPlay").click()
    page.wait_for_timeout(900)
    page.locator("#btnLive").click()
    page.wait_for_timeout(1000)
    video = page.video
    ctx.close()
    save_video(video, "video-gol-quatro-angulos.webm")


def production_video(browser):
    ctx = browser.new_context(viewport={"width": 1280, "height": 720}, record_video_dir=str(OUT))
    page = ctx.new_page()
    page.goto(f"{ROOT}/producao.html?scenario=long-goal&seed=video-producao", wait_until="networkidle")
    page.wait_for_function("() => window.OnAirProduction && window.OnAirProduction.match.bus.byType('GOAL').length > 0", timeout=60000)
    page.locator("#btnPrepA").click()
    page.locator("#btnSlow").click()
    page.locator("#btnPlayReplay").click()
    page.wait_for_timeout(1200)
    page.locator("#btnDsk").click()
    page.locator("#btnStreamStart").click()
    page.wait_for_timeout(600)
    page.locator('[data-fault="internet"]').click()
    page.wait_for_timeout(700)
    page.locator("#btnRecover").click()
    page.wait_for_timeout(700)
    page.locator("#directorInput").fill("volta ao vivo")
    page.locator("#btnDirector").click()
    page.wait_for_timeout(700)
    video = page.video
    ctx.close()
    save_video(video, "video-producao-integrada.webm")


def main():
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True, args=["--disable-gpu"])
        replay_video(browser)
        production_video(browser)
        browser.close()


if __name__ == "__main__":
    main()
