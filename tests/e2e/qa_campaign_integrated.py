"""QA real da campanha consolidada no navegador (Playwright/Chromium).

Distinção honesta de escopo:
  * INJEÇÃO DE ESTADO (somente preparação): xp alto na carreira para desbloquear
    C15/C31 e bancada com a solução de referência de cada amostra. Nada disso
    altera regras, briefings, referências ou o motor.
  * INTERAÇÃO REAL: abrir #fases, clicar em Jogar na amostra, clicar em
    Testar transmissão e ler o modal de resultado.

Uso: python tests/e2e/qa_campaign_integrated.py
Porta: QA_PORT=<porta> (padrão 8099).
"""
import json
import os
import sys
from playwright.sync_api import sync_playwright

PORT = os.environ.get('QA_PORT', '8099')
BASE = f'http://127.0.0.1:{PORT}/'
SAMPLES = [
    ('c1-esports', 'C1'),
    ('c15-arena-esports-2', 'C15'),
    ('c31-estudio-ptz-remoto', 'C31'),
]
EVIDENCE = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..', 'homologacao', 'evidencias'))

PREPARE = """async (ids) => {
  const { REFERENCES } = await import('/src/data/solutions.js');
  localStorage.setItem('onair-carreira-v1', JSON.stringify({
    version: 1, xp: 20000, money: 0, cards: 1, phases: {}
  }));
  const out = {};
  for (const id of ids) {
    const state = REFERENCES[id]();
    out[id] = {
      state: {
        devices: state.devices, cables: state.cables,
        seq: state.devices.length + 1, mistakes: 0, mistakeLog: []
      },
      seen: true, difficulty: 'normal'
    };
    localStorage.setItem('onair-bancada-' + id, JSON.stringify(out[id]));
  }
  return Object.fromEntries(Object.entries(out).map(([id, v]) => [id, v.state.devices.length]));
}"""


def main():
    errors = []
    report = {'samples': [], 'state_injection': True, 'real_interaction': True}
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        page = browser.new_page(viewport={'width': 1440, 'height': 900})
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
        page.goto(BASE, wait_until='networkidle')
        injected = page.evaluate(PREPARE, [i for i, _ in SAMPLES])
        print('INJEÇÃO DE ESTADO (preparação):', json.dumps(injected, ensure_ascii=False))
        page.reload(wait_until='networkidle')

        # Abre a tela de fases pela interface (ela já abre sozinha numa carreira nova).
        if not page.locator('#fases.show').count():
            page.click('#bFases')
        page.wait_for_selector('#fases.show')
        assert page.locator('[data-play]').count() >= 47, 'fases jogáveis não aparecem em #fases'
        assert page.locator('#fases .fcard.soon').count() == 0, 'UPCOMING anuncia fase jogável'
        for _, label in SAMPLES:
            assert page.locator(f'[data-play="{_}"]').count() == 1, f'{label}: card ausente ou travado'
        os.makedirs(EVIDENCE, exist_ok=True)
        page.screenshot(path=os.path.join(EVIDENCE, 'campaign-integrated-fases.png'), full_page=False)

        for ident, label in SAMPLES:
            # Interação real: selecionar a fase na tela de fases.
            page.click(f'[data-play="{ident}"]')
            page.wait_for_function('(id) => document.querySelector("#phase")?.textContent.includes(id)', arg=label)
            devices = page.locator('#board .dev').count()
            assert devices > 0, f'{label}: bancada vazia após selecionar a fase'
            # Interação real: testar transmissão e concluir.
            page.click('#bTest')
            page.wait_for_selector('#result.show', timeout=10000)
            title = page.locator('#rT').inner_text()
            ok_rows = page.locator('#result .why li.ok').count()
            filled = page.locator('#result .stars svg.fill, #result .stars .on').count()
            career = page.evaluate('JSON.parse(localStorage.getItem("onair-carreira-v1"))')
            passed = page.locator('#rT.no').count() == 0 and ok_rows == 3 and bool(career.get('phases', {}).get(ident))
            report['samples'].append({
                'id': ident, 'label': label, 'devices': devices,
                'result_title': title, 'ok_rows': ok_rows, 'filled_stars': filled,
                'career_record': career.get('phases', {}).get(ident), 'passed': passed
            })
            print(('OK   ' if passed else 'FALHA'), label, '|', title, '| linhas ok:', ok_rows, '|_devices:', devices)
            page.screenshot(path=os.path.join(EVIDENCE, f'campaign-integrated-{label}.png'), full_page=False)
            page.click('#rClose')
            page.click('#bFases')
            page.wait_for_selector('#fases.show')
        browser.close()

    report['console_errors'] = errors
    with open(os.path.join(os.path.dirname(__file__), '..', '..', 'qa-campaign-integrated.json'), 'w', encoding='utf-8') as f:
        json.dump(report, f, ensure_ascii=False, indent=2)
    ok = all(s['passed'] for s in report['samples'])
    print('QA INTEGRADA:', 'OK' if ok else 'FALHA', '| erros de console:', len(errors))
    return 0 if ok else 1


if __name__ == '__main__':
    sys.exit(main())
