"""QA de navegador do dia do evento (#17) e da loja/inventário (#16).

Uso:
    python tests/e2e/qa_day_shop.py
    QA_PORT=8080 python tests/e2e/qa_day_shop.py

Os módulos são montados diretamente via import dinâmico, como o extras.js fará na
integração. A carreira usa o helper de seed do repositório (_seed.py) e o servidor
respeita QA_PORT ou homologacao/server.port, como os outros QAs.
"""
# -*- coding: utf-8 -*-
import json
import os
import sys
from playwright.sync_api import sync_playwright
from _seed import INTRO_CAREER

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
PORT = os.environ.get('QA_PORT')
if not PORT:
    port_file = os.path.join(ROOT, 'homologacao', 'server.port')
    if os.path.exists(port_file):
        PORT = open(port_file, encoding='utf-8').read().strip()
if not PORT:
    print('Defina QA_PORT ou inicie INICIAR-ONAIR-HOMOLOGACAO.ps1.')
    sys.exit(2)
BASE = f'http://127.0.0.1:{PORT}'
OUT = os.path.join(ROOT, 'homologacao', 'evidencias')
os.makedirs(OUT, exist_ok=True)
RESULTS, CONSOLE = [], []


def check(name, cond, info=''):
    RESULTS.append((bool(cond), name, info))
    print(('OK    ' if cond else 'FALHA ') + name + (f'  [{info}]' if info else ''))


def seed_career(page, money=5000):
    """Carreira inicial do _seed.py com caixa suficiente para o QA da loja."""
    career = dict(INTRO_CAREER)
    career['money'] = money
    script = (
        "localStorage.setItem('onair-carreira-v1', %s);"
        "localStorage.setItem('onair-fase-atual', 'f1-forum');"
    ) % json.dumps(json.dumps(career, ensure_ascii=False))
    page.add_init_script(script)


def mount_day(page, phase='f1-forum', duration=120, seed=7):
    page.evaluate("""async ([phase, duration, seed]) => {
        const mod = await import('/src/ui/day-panel.js');
        if (window.__dayPanel && window.__dayPanel.destroy) window.__dayPanel.destroy();
        window.__dayPanel = mod.mountDayPanel({
            phaseId: phase,
            storage: localStorage,
            durationMin: duration,
            seed,
        });
    }""", [phase, duration, seed])
    page.wait_for_timeout(250)


def mount_shop(page):
    page.evaluate("""async () => {
        const mod = await import('/src/ui/shop.js');
        if (window.__shop && window.__shop.destroy) window.__shop.destroy();
        window.__shop = mod.mountShop({ storage: localStorage });
    }""")
    page.wait_for_timeout(250)


def close_brief(page):
    if page.locator('#brief.show').count():
        page.evaluate("document.getElementById('bStart').click()")
        page.wait_for_timeout(250)


def text(page, selector):
    return page.locator(selector).first.inner_text().strip()


with sync_playwright() as p:
    browser = p.chromium.launch()

    # ------------------------------------------------------------------ dia do evento
    page = browser.new_page(locale='pt-BR', viewport={'width': 1440, 'height': 900})
    page.on('console', lambda m: CONSOLE.append(m.text) if m.type == 'error' else None)
    page.on('pageerror', lambda e: CONSOLE.append(str(e)))
    seed_career(page, 5000)
    page.goto(f'{BASE}/index.html')
    page.wait_for_timeout(800)
    close_brief(page)
    mount_day(page)

    check('painel do dia aparece', page.locator('#dayPanel').count() == 1)
    check('painel começa pausado', 'Iniciar' in text(page, '#dpToggle'), text(page, '#dpToggle'))
    check('relógio inicial é 14:00', text(page, '#dpClock') == '14:00', text(page, '#dpClock'))
    check('velocidade inicial é 40x', '40x' in text(page, '#dpSpeedLabel'), text(page, '#dpSpeedLabel'))

    paused_clock = text(page, '#dpClock')
    page.wait_for_timeout(1600)
    check('relógio não anda enquanto pausado', text(page, '#dpClock') == paused_clock, text(page, '#dpClock'))

    page.click('#dpToggle')
    page.wait_for_timeout(2300)
    running_clock = text(page, '#dpClock')
    check('Iniciar faz o relógio andar', running_clock != paused_clock, f'{paused_clock} -> {running_clock}')
    check('botão vira Pausar', 'Pausar' in text(page, '#dpToggle'), text(page, '#dpToggle'))

    page.click('#dpToggle')
    page.wait_for_timeout(300)
    paused_again = text(page, '#dpClock')
    page.wait_for_timeout(1500)
    check('Pausar congela o relógio', text(page, '#dpClock') == paused_again, text(page, '#dpClock'))

    labels = page.locator('#dpAgenda li .lbl').all_inner_texts()
    check('agenda tem as cinco etapas', len(labels) == 5, ','.join(labels))
    check('agenda contém montagem, almoço, ensaio, evento e desmontagem',
          all(item in labels for item in ['Montagem', 'Almoço', 'Ensaio', 'Evento', 'Desmontagem']), ','.join(labels))
    check('marcador atual começa no evento', text(page, '#dpAgenda li.current .lbl') == 'Evento')

    page.click('#dayPanel [data-speed="1"]')
    check('velocidade 1x selecionável', '1x' in text(page, '#dpSpeedLabel'), text(page, '#dpSpeedLabel'))
    page.click('#dayPanel [data-speed="4"]')
    check('velocidade 4x selecionável', '4x' in text(page, '#dpSpeedLabel'), text(page, '#dpSpeedLabel'))
    page.click('#dayPanel [data-speed="40"]')
    check('velocidade 40x selecionável', '40x' in text(page, '#dpSpeedLabel'), text(page, '#dpSpeedLabel'))

    page.click('#dpCollapse')
    page.wait_for_timeout(150)
    collapsed = page.locator('#dayPanel').get_attribute('data-collapsed') == 'true'
    body_hidden = not page.locator('#dayPanel .dp-body').is_visible()
    check('painel fecha e recolhe o corpo', collapsed and body_hidden)
    page.click('#dpCollapse')
    page.wait_for_timeout(150)
    check('painel reabre', page.locator('#dayPanel').get_attribute('data-collapsed') == 'false' and page.locator('#dayPanel .dp-body').is_visible())

    # Avança no relógio do dia, não em segundos reais, para o QA não depender de espera longa.
    page.evaluate("window.__dayPanel.advance(60)")
    page.wait_for_timeout(350)
    check('notificação de evento aparece ao chegar no horário', page.locator('#dayPanel .dp-event').count() == 1)
    check('card tem opções clicáveis', page.locator('#dayPanel .dp-option').count() >= 2,
          str(page.locator('#dayPanel .dp-option').count()))
    check('card mostra prazo visual', page.locator('#dayPanel [data-dp-sla-bar]').count() == 1)

    satisfaction_before = int(text(page, '#dpClientVal'))
    team_before = int(text(page, '#dpTeamVal'))
    page.screenshot(path=os.path.join(OUT, 'dia-evento-painel.png'), full_page=False)
    page.click('#dayPanel .dp-option')
    page.wait_for_timeout(400)
    satisfaction_after = int(text(page, '#dpClientVal'))
    team_after = int(text(page, '#dpTeamVal'))
    check('escolha altera satisfação do cliente ou da equipe',
          satisfaction_after != satisfaction_before or team_after != team_before,
          f'cliente {satisfaction_before}->{satisfaction_after}, equipe {team_before}->{team_after}')

    saved = page.evaluate("JSON.parse(localStorage.getItem('onair-dia-evento-f1-forum'))")
    resolved = [event for event in saved['day']['agenda'] if event.get('status') == 'resolved']
    check('dia foi persistido na chave da fase', saved['version'] == 1 and saved['phaseId'] == 'f1-forum')
    check('cada evento foi resolvido uma vez', len(resolved) == 1 and len(saved['day']['log']) == 1,
          f'{len(resolved)} resolvidos, {len(saved["day"]["log"])} registros')
    check('satisfação persistida bate com a tela', int(saved['day']['satisfaction']) == satisfaction_after,
          f'{saved["day"]["satisfaction"]} vs {satisfaction_after}')
    persisted_satisfaction = satisfaction_after

    # Reload: o painel deve retomar o mesmo dia e a mesma satisfação, sem sortear de novo.
    page.reload()
    page.wait_for_timeout(800)
    close_brief(page)
    mount_day(page)
    check('reload retoma o mesmo dia', int(text(page, '#dpClientVal')) == persisted_satisfaction,
          text(page, '#dpClientVal'))
    saved_again = page.evaluate("JSON.parse(localStorage.getItem('onair-dia-evento-f1-forum'))")
    resolved_again = [event for event in saved_again['day']['agenda'] if event.get('status') == 'resolved']
    check('reload não duplica a resolução', len(resolved_again) == 1 and len(saved_again['day']['log']) == 1,
          f'{len(resolved_again)} resolvidos')

    page.evaluate("window.__dayPanel.advance(1000)")
    page.wait_for_timeout(400)
    summary = page.locator('#dayPanel .dp-result')
    check('resumo final aparece no fim do dia', summary.count() == 1)
    summary_text = summary.inner_text() if summary.count() else ''
    check('resumo mostra satisfação, aditivos e pendências',
          all(term in summary_text for term in ['Satisfação do cliente', 'Aditivos', 'Pendências']),
          summary_text[:90])
    page.screenshot(path=os.path.join(OUT, 'dia-evento-resumo.png'), full_page=False)
    page.evaluate("window.__dayPanel.destroy()")
    page.wait_for_timeout(150)
    check('destroy limpa o painel do dia', page.locator('#dayPanel').count() == 0)

    # ------------------------------------------------------------------ loja/inventário
    shop_page = browser.new_page(locale='pt-BR', viewport={'width': 1440, 'height': 900})
    shop_page.on('console', lambda m: CONSOLE.append(m.text) if m.type == 'error' else None)
    shop_page.on('pageerror', lambda e: CONSOLE.append(str(e)))
    seed_career(shop_page, 5000)
    shop_page.goto(f'{BASE}/index.html')
    shop_page.wait_for_timeout(800)
    close_brief(shop_page)
    mount_shop(shop_page)
    check('botão Loja não aparece com a carreira fechada', shop_page.locator('#shopOpen').count() == 0)

    shop_page.click('#bCareer')
    shop_page.wait_for_timeout(350)
    check('modal de carreira abre', shop_page.locator('#career.show').count() == 1)
    check('botão Loja é injetado no modal de carreira', shop_page.locator('#shopOpen').count() == 1
          and 'Loja' in shop_page.locator('#shopOpen').inner_text())

    shop_page.click('#shopOpen')
    shop_page.wait_for_timeout(300)
    check('modal da loja abre', shop_page.locator('#shopModal.show').count() == 1)
    check('loja mostra o saldo da carreira', '5.000' in text(shop_page, '#shopMoney'), text(shop_page, '#shopMoney'))
    check('loja lista itens compráveis', shop_page.locator('#shopModal [data-shop-buy]').count() > 50,
          str(shop_page.locator('#shopModal [data-shop-buy]').count()))
    check('loja começa com patrimônio vazio', 'Nenhum equipamento' in text(shop_page, '#shopOwned'))

    shop_page.click('#shopModal [data-shop-buy="pilhas"]')
    shop_page.wait_for_timeout(350)
    career_after = shop_page.evaluate("JSON.parse(localStorage.getItem('onair-carreira-v1'))")
    inventory_after = shop_page.evaluate("JSON.parse(localStorage.getItem('onair-inventario-v1'))")
    money_ok = career_after['money'] == 4900
    inv_ok = any(item.get('id') == 'pilhas' and item.get('qty') == 1 for item in inventory_after.get('items', []))
    check('compra com saldo reduz o caixa', money_ok, str(career_after['money']))
    check('compra com saldo aumenta o inventário', inv_ok)
    check('saldo da loja é atualizado', '4.900' in text(shop_page, '#shopMoney'), text(shop_page, '#shopMoney'))
    check('patrimônio mostra o item e o valor total', 'Pilhas' in text(shop_page, '#shopOwned') and '$ 100' in text(shop_page, '#shopTotal'),
          text(shop_page, '#shopTotal'))
    shop_page.screenshot(path=os.path.join(OUT, 'loja-inventario.png'), full_page=False)

    # Saldo insuficiente: altera só o storage e reabre a loja para reler o contrato.
    shop_page.evaluate("""() => {
        const career = JSON.parse(localStorage.getItem('onair-carreira-v1'));
        career.money = 50;
        localStorage.setItem('onair-carreira-v1', JSON.stringify(career));
    }""")
    shop_page.click('#shopModal [data-shop-close]')
    shop_page.wait_for_timeout(150)
    shop_page.click('#shopOpen')
    shop_page.wait_for_timeout(250)
    check('loja relê o saldo ao reabrir', '50' in text(shop_page, '#shopMoney'), text(shop_page, '#shopMoney'))
    shop_page.click('#shopModal [data-shop-buy="pilhas"]')
    shop_page.wait_for_timeout(300)
    error_text = text(shop_page, '#shopError') if shop_page.locator('#shopError').is_visible() else ''
    check('compra sem saldo mostra erro', 'Saldo insuficiente' in error_text and 'faltam' in error_text, error_text)
    career_low = shop_page.evaluate("JSON.parse(localStorage.getItem('onair-carreira-v1'))")
    inventory_low = shop_page.evaluate("JSON.parse(localStorage.getItem('onair-inventario-v1'))")
    qty_low = sum(item.get('qty', 0) for item in inventory_low.get('items', []) if item.get('id') == 'pilhas')
    check('compra sem saldo não mexe no caixa nem no inventário', career_low['money'] == 50 and qty_low == 1,
          f'caixa {career_low["money"]}, pilhas {qty_low}')
    shop_page.screenshot(path=os.path.join(OUT, 'loja-sem-saldo.png'), full_page=False)
    shop_page.evaluate("window.__shop.destroy()")
    shop_page.wait_for_timeout(150)
    check('destroy limpa a loja e o botão do modal',
          shop_page.locator('#shopModal').count() == 0 and shop_page.locator('#shopOpen').count() == 0)

    # ------------------------------------------------------------------ mobile 390 px
    mobile = browser.new_page(locale='pt-BR', viewport={'width': 390, 'height': 844})
    mobile.on('console', lambda m: CONSOLE.append(m.text) if m.type == 'error' else None)
    mobile.on('pageerror', lambda e: CONSOLE.append(str(e)))
    # Sem fase escolhida o app abre o mapa de fases no boot; o seed deixa o cenário
    # mobile igual ao do jogo já iniciado.
    seed_career(mobile, 0)
    mobile.goto(f'{BASE}/index.html')
    mobile.wait_for_timeout(800)
    close_brief(mobile)
    mount_day(mobile)
    mobile.evaluate("window.__dayPanel.advance(60)")
    mobile.wait_for_timeout(300)
    box = mobile.locator('#dayPanel').bounding_box()
    overflow = mobile.evaluate("() => document.documentElement.scrollWidth - window.innerWidth")
    options_overflow = mobile.evaluate("""() => {
        const panel = document.getElementById('dayPanel').getBoundingClientRect();
        return [...document.querySelectorAll('#dayPanel .dp-option')].some((node) => {
            const r = node.getBoundingClientRect();
            return r.left < panel.left - 1 || r.right > panel.right + 1;
        });
    }""")
    check('painel do dia cabe em 390 px', bool(box) and box['x'] >= 0 and box['x'] + box['width'] <= 390.5,
          str(box))
    check('mobile não cria overflow horizontal', overflow <= 0, f'{overflow}px')
    check('opções do evento não vazam do painel no mobile', not options_overflow)
    mobile.screenshot(path=os.path.join(OUT, 'dia-evento-mobile-390.png'), full_page=False)

    mobile.evaluate("""async () => {
        const mod = await import('/src/ui/shop.js');
        if (window.__shop && window.__shop.destroy) window.__shop.destroy();
        window.__shop = mod.mountShop({ storage: localStorage });
        window.__shop.open();
    }""")
    mobile.wait_for_timeout(300)
    shop_box = mobile.locator('#shopModal .shop-sheet').bounding_box()
    shop_overflow = mobile.evaluate("""() => {
        const sheet = document.querySelector('#shopModal .shop-sheet');
        return {
            page: document.documentElement.scrollWidth - window.innerWidth,
            sheet: sheet.scrollWidth - sheet.clientWidth,
            list: document.querySelector('#shopList').scrollWidth - document.querySelector('#shopList').clientWidth,
        };
    }""")
    check('loja cabe em 390 px', bool(shop_box) and shop_box['x'] >= 0 and shop_box['x'] + shop_box['width'] <= 390.5,
          str(shop_box))
    check('loja mobile não cria overflow horizontal',
          shop_overflow['page'] <= 0 and shop_overflow['sheet'] <= 0 and shop_overflow['list'] <= 0,
          str(shop_overflow))
    mobile.screenshot(path=os.path.join(OUT, 'loja-mobile-390.png'), full_page=False)

    check('console limpo nos cenários de dia e loja', not CONSOLE, ' | '.join(CONSOLE[:4]))
    browser.close()

falhas = [result for result in RESULTS if not result[0]]
print(f'\n{len(RESULTS) - len(falhas)}/{len(RESULTS)} verificações OK; screenshots em {OUT}')
sys.exit(1 if falhas else 0)
