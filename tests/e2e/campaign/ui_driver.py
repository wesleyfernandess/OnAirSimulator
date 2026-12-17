#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Primitivas endurecidas da bancada do OnAirSimulator (sem espera fixa).

Complementa docs/homologacao/qa-matrix/qa_phase.py: aqui NÃO existe
wait_for_timeout. Cada passo espera uma CONDIÇÃO observável (elemento visível,
save atualizado, resultado aberto) com timeout e diagnóstico (aviso, contagem
de equipamentos/cabos/erros e URL).

As interações usam os Pointer Events reais do jogo via mouse do Playwright
(pointerdown/pointermove/pointerup):
  - arrastar equipamento do catálogo para a bancada;
  - reposicionar um card pela alça (`.hd`);
  - ligar cabos porta a porta (arrasto de verdade).
O caminho de clique (clique na origem, clique no destino) continua disponível
para quando as duas pontas não cabem juntas na tela - o jogo suporta os dois.
"""
from __future__ import annotations

import json

VIEW = {"width": 1440, "height": 900}


class DriverError(RuntimeError):
    """Falha de interação/validação da UI, sempre com diagnóstico."""


# ---------------------------------------------------------------- leitura do save
def bench_key(pid):
    return f"onair-bancada-{pid}"


def read_save(page, pid):
    raw = page.evaluate("k => localStorage.getItem(k)", bench_key(pid))
    if not raw:
        return {"state": {"devices": [], "cables": [], "mistakes": 0}, "seen": False, "difficulty": None}
    try:
        return json.loads(raw)
    except json.JSONDecodeError:
        return {"state": {"devices": [], "cables": [], "mistakes": 0}, "seen": False, "difficulty": None}


def state(page, pid):
    return read_save(page, pid).get("state") or {}


def career(page):
    c = page.evaluate(
        "() => { try { return JSON.parse(localStorage.getItem('onair-carreira-v1')) } catch { return null } }"
    )
    return c or {"version": 1, "xp": 0, "money": 0, "cards": 1, "phases": {}}


def toast(page):
    return page.evaluate("() => document.querySelector('#tMsg')?.textContent || ''")


def summary(page, pid=None):
    bits = [f"url={page.url}"]
    if pid:
        s = state(page, pid)
        bits.append(
            f"devices={len(s.get('devices') or [])} cables={len(s.get('cables') or [])} "
            f"mistakes={s.get('mistakes') or 0}"
        )
    bits.append(f"aviso={toast(page)!r}")
    return "; ".join(bits)


# ---------------------------------------------------------------- esperas por condição
def wait_save(page, pid, predicate, what, timeout=8000):
    """Espera o save da bancada satisfazer `predicate` (JS com `s` e `data`)."""
    key = json.dumps(bench_key(pid))
    js = f"""() => {{
      const raw = localStorage.getItem({key});
      if (!raw) return false;
      let data;
      try {{ data = JSON.parse(raw); }} catch (e) {{ return false; }}
      const s = data.state || {{}};
      try {{ return !!({predicate}); }} catch (e) {{ return false; }}
    }}"""
    try:
        page.wait_for_function(js, timeout=timeout, polling=100)
    except Exception as exc:
        raise DriverError(f"timeout {timeout}ms esperando {what} [{summary(page, pid)}]") from exc


def wait_ui(page, expr, what, timeout=8000):
    """Espera uma expressão booleana da UI ficar verdadeira."""
    try:
        page.wait_for_function(f"() => ({expr})", timeout=timeout, polling=100)
    except Exception as exc:
        raise DriverError(f"timeout {timeout}ms esperando {what} [{summary(page)}]") from exc


def wait_visible(page, selector, what, timeout=8000):
    try:
        page.wait_for_selector(selector, state="visible", timeout=timeout)
    except Exception as exc:
        raise DriverError(f"timeout {timeout}ms esperando {what} visível [{summary(page)}]") from exc


def wait_hidden(page, selector, what, timeout=8000):
    try:
        page.wait_for_selector(selector, state="hidden", timeout=timeout)
    except Exception as exc:
        raise DriverError(f"timeout {timeout}ms esperando {what} sumir [{summary(page)}]") from exc


# ---------------------------------------------------------------- sessão
def open_context(browser, base, mode, xp, errors):
    """Abre o jogo.

    A/C: perfil preparado (XP injetado, atalho registrado pelo chamador).
    B: carreira limpa, nada injetado (jogador real).
    """
    ctx = browser.new_context(viewport=VIEW)
    if mode in ("A", "C"):
        setup = (
            "localStorage.setItem('onair-carreira-v1', JSON.stringify("
            "{version: 1, xp: %d, money: 0, phases: {}}));" % int(xp)
        )
    else:
        setup = ""
    # Só prepara na PRIMEIRA carga do documento: init script roda de novo no reload
    # (modo C), e limpar ali apagaria bancada/carreira que o reload deve restaurar.
    ctx.add_init_script(
        "if (!sessionStorage.getItem('onair-qa-init')) {"
        f" localStorage.clear(); {setup}"
        " sessionStorage.setItem('onair-qa-init', '1');"
        "}"
    )
    page = ctx.new_page()
    page.on("pageerror", lambda e: errors.append(f"pageerror: {e}"))
    page.on("console", lambda m: m.type == "error" and errors.append(f"console: {m.text}"))
    page.goto(base, wait_until="domcontentloaded")
    page.wait_for_selector(".top", timeout=15000)
    return ctx, page


def wait_phase_ready(page, pid, timeout=15000, expected_fixed=()):
    """Bancada pronta para montar SEM exigir equipamento nenhum.

    O critério antigo (`#board .dev` > 0) confundia "tem card" com "carregou":
    falhava em fase com venue vazio (ex. C17/C23) e podia passar com a bancada
    da fase ANTERIOR ainda na tela. Aqui esperamos o estado real: briefing
    encerrado, tela de fases fechada, bancada visível, catálogo renderizado,
    controles habilitados, todo equipamento salvo desenhado e os tipos fixos
    esperados presentes (quando o chamador conhece o venue). Venue vazio passa.
    """
    key = json.dumps(bench_key(pid))
    expected = json.dumps([str(t) for t in expected_fixed or ()])
    check = (
        "() => {"
        " const q = (s) => document.querySelector(s);"
        " const shown = (s) => { const el = q(s); return !!el && el.classList.contains('show'); };"
        " const visible = (el) => !!el && el.getClientRects().length > 0;"
        " if (shown('#brief') || shown('#result') || shown('#fases')) return false;"
        f" if (localStorage.getItem('onair-fase-atual') !== {json.dumps(pid)}) return false;"
        " const boardEl = q('#board'), catEl = q('#cat'), testEl = q('#bTest');"
        " if (!visible(boardEl) || !visible(testEl) || testEl.disabled) return false;"
        " if (!catEl || !catEl.querySelector('[data-add]')) return false;"
        f" const raw = localStorage.getItem({key});"
        " let saved = [];"
        " if (raw) { try { saved = (JSON.parse(raw).state || {}).devices || []; } catch (e) { return false; } }"
        " const dom = new Set([...document.querySelectorAll('#board .dev')].map((el) => el.dataset.uid));"
        " for (const d of saved) if (!dom.has(d.uid)) return false;"
        f" for (const type of {expected}) if (![...dom].some((u) => u.split('#')[0] === type)) return false;"
        " return true;"
        "}"
    )
    try:
        wait_ui(page, f"({check})()", "bancada pronta", timeout)
    except DriverError as exc:
        saved = [d.get("uid") for d in (state(page, pid).get("devices") or [])]
        raise DriverError(
            f"{exc}; fixos esperados={list(expected_fixed)}; dom={bench_uids(page)}; save={saved}"
        ) from exc


def open_phase(page, pid, timeout=15000, expected_fixed=()):
    """Abre a fase pelo card da tela de fases. False se a fase não está liberada.

    `expected_fixed` (opcional) são os tipos fixos do local que DEVEM estar na
    bancada; sem eles, a prontidão confere só o que está salvo/desenhado.
    """
    # Os módulos ESM podem ainda estar carregando: o clique em #bFases só faz
    # efeito depois que app.js montou a UI. Catálogo renderizado é esse sinal
    # (evita clicar cedo e esperar em vão a tela de fases).
    wait_ui(page, "document.querySelectorAll('#cat [data-add]').length > 0",
            "catálogo renderizado", timeout)
    if page.locator("#fases.show").count() == 0:
        page.locator("#bFases").click()
        wait_visible(page, "#fases.show", "tela de fases", timeout)
    card = page.locator(f'#fasesBody [data-play="{pid}"]')
    if card.count() == 0:
        return False
    card.first.scroll_into_view_if_needed()
    card.first.click()
    # Clicar na fase ATUAL só devolve o foco: a tela de fases continua aberta.
    if page.locator("#fases.show").count():
        page.keyboard.press("Escape")
        wait_hidden(page, "#fases.show", "tela de fases", 3000)
    # Primeira visita: o briefing abre na hora; já vista: a bancada já está lá.
    # A espera antiga (`#brief.show, #board .dev`) podia resolver com o card da
    # fase anterior antes de o briefing novo aparecer.
    if page.locator("#brief.show").count():
        page.locator("#bStart").click()
        wait_hidden(page, "#brief.show", "briefing", timeout)
    wait_phase_ready(page, pid, timeout, expected_fixed)
    return True


def onboarding_will_start(page):
    """Carreira nova (sem XP/fases) e onboarding ainda não concluído?"""
    return page.evaluate(
        "() => {"
        " const c = JSON.parse(localStorage.getItem('onair-carreira-v1') || 'null');"
        " const p = JSON.parse(localStorage.getItem('onair-onboarding-v1') || 'null');"
        " const isNew = !c || (!c.xp && !Object.keys(c.phases || {}).length);"
        " return isNew && !(p && p.done);"
        "}"
    )


def settle_onboarding(page, timeout=3000):
    """Carreira nova: o jogo abre o tutorial ao clicar na fase; sai dele pela UI
    (o handler do jogo restaura a bancada original). Devolve True se saiu."""
    if not onboarding_will_start(page):
        return False
    wait_visible(page, "#onair-tutorial", "tutorial de carreira nova", timeout)
    page.locator("#tutExit").click()
    wait_hidden(page, "#onair-tutorial", "tutorial", 5000)
    return True


def open_result_and_read(page, timeout=25000):
    """Clica em Testar e espera o resultado abrir; devolve (estrelas, texto)."""
    page.locator("#bTest").click()
    wait_visible(page, "#result.show", "resultado do teste", timeout)
    wait_ui(
        page,
        "(() => { const b = document.querySelector('#resBody'); return !!b && (b.querySelector('.stars') || b.querySelector('.fails')); })()",
        "conteúdo do resultado",
        timeout,
    )
    stars = page.eval_on_selector_all("#resBody .stars svg.star.on", "els => els.length")
    return stars, page.locator("#resBody").inner_text()


def close_result(page, timeout=5000):
    if page.locator("#result.show").count():
        page.locator("#rClose").click()
        wait_hidden(page, "#result.show", "resultado fechado", timeout)


def read_checklist(page):
    return page.eval_on_selector_all(
        "#reqs li",
        "els => els.map(e => ({ ok: e.classList.contains('ok'), "
        "text: e.innerText.replace(/\\s+/g, ' ').trim() }))",
    )


# ---------------------------------------------------------------- bancada
def bench_uids(page):
    return page.eval_on_selector_all(".dev", "els => els.map(e => e.dataset.uid)")


def device_pos(page, uid):
    return page.evaluate(
        "u => { const el = document.querySelector('.dev[data-uid=\"' + CSS.escape(u) + '\"]');"
        " return el ? { x: el.offsetLeft, y: el.offsetTop, w: el.offsetWidth, h: el.offsetHeight } : null; }",
        uid,
    )


def port_locator(page, uid, port):
    return page.locator(f'.port[data-uid="{uid}"][data-port="{port}"] i')


def port_center(page, uid, port):
    loc = port_locator(page, uid, port)
    if loc.count() == 0:
        return None
    box = loc.first.bounding_box()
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


def stage_drop_point(page, fx=0.55, fy=0.30):
    box = page.locator("#stage").bounding_box()
    if not box:
        raise DriverError("palco sem caixa visível")
    return box["x"] + box["width"] * fx, box["y"] + box["height"] * fy


def board_origin(page):
    box = page.locator("#board").bounding_box()
    return (box["x"], box["y"]) if box else (0.0, 0.0)


def catalog_item(page, typ):
    """Item do catálogo visível (aba e departamento certos)."""
    sel = f'#cat [data-add="{typ}"]'
    if page.locator(sel).count() == 0:
        other = page.locator('#catTabs [aria-selected="false"]')
        if other.count() == 0:
            raise DriverError(f'equipamento "{typ}" não está no catálogo')
        other.first.click()
    it = page.locator(sel).first
    if it.count() == 0:
        raise DriverError(f'equipamento "{typ}" não está no catálogo')
    if not it.is_visible():
        dept = it.evaluate("el => el.closest('[data-dept]').dataset.dept")
        chip = page.locator(f'#cat [data-chip="{dept}"]')
        if chip.count():
            chip.first.click()
        else:
            page.locator(f'#cat details[data-dept="{dept}"] > summary').first.click()
    it.scroll_into_view_if_needed()
    wait_visible(page, sel, f'item "{typ}" do catálogo', 5000)
    return page.locator(sel).first


# ---------------------------------------------------------------- arrastos reais
def drag_catalog_item(page, item, target):
    """Arrasta um item do catálogo até `target` (coordenadas de tela)."""
    box = item.bounding_box()
    if not box:
        raise DriverError("item do catálogo sem caixa visível")
    sx, sy = box["x"] + box["width"] / 2, box["y"] + box["height"] / 2
    page.mouse.move(sx, sy)
    page.mouse.down()
    page.mouse.move(sx + 12, sy + 8, steps=3)  # passa o limiar de 6 px do jogo
    page.mouse.move(target[0], target[1], steps=12)
    page.mouse.move(target[0], target[1])  # posição final exata
    page.mouse.up()


def drag_card(page, uid, dx, dy):
    """Começa o arrasto do card pela alça; o chamador confere e solta (mouse.up)."""
    loc = page.locator(f'.dev[data-uid="{uid}"] .hd')
    loc.first.scroll_into_view_if_needed()
    box = loc.first.bounding_box()
    if not box:
        raise DriverError(f"card {uid} sem alça visível")
    x0, y0 = box["x"] + 30, box["y"] + box["height"] / 2
    page.mouse.move(x0, y0)
    page.mouse.down()
    page.mouse.move(x0 + dx / 2, y0 + dy / 2, steps=6)
    page.mouse.move(x0 + dx, y0 + dy, steps=6)
    return x0, y0


def drag_ports(page, a, b):
    """Liga duas portas com arrasto real de ponteiro."""
    page.mouse.move(a[0], a[1])
    page.mouse.down()
    page.mouse.move((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, steps=6)
    page.mouse.move(b[0], b[1], steps=8)
    page.mouse.up()


def click_ports(page, a_loc, b_loc):
    """Liga duas portas pelo caminho de clique (origem seleciona, destino liga)."""
    a_loc.click()
    page.wait_for_selector(".port.sel", timeout=3000)
    b_loc.scroll_into_view_if_needed()
    b_loc.click()


# ---------------------------------------------------------------- cabos
def wire_nan(page):
    return page.evaluate(
        "() => [...document.querySelectorAll('#wires path[data-cable]')]"
        ".filter(p => /NaN|Infinity|undefined/.test(p.getAttribute('d') || ''))"
        ".map(p => p.dataset.cable)"
    )


def check_wires(page, cables, tol=2.0):
    """Confere cada cabo salvo: caminho existe, sem NaN e pontas nas portas."""
    js = r"""(args) => {
      const { cables, tol } = args;
      const board = document.querySelector('#board');
      const br = board.getBoundingClientRect();
      const dot = (uid, port) => {
        const el = board.querySelector('.port[data-uid="' + CSS.escape(uid) + '"][data-port="' + CSS.escape(port) + '"] i');
        if (!el) return null;
        const r = el.getBoundingClientRect();
        return [r.left - br.left + r.width / 2, r.top - br.top + r.height / 2];
      };
      const res = { cables: cables.length, paths: 0, nan: [], missing: [], mismatched: [], maxErr: 0 };
      for (const c of cables) {
        const p = document.querySelector('#wires path[data-cable="' + CSS.escape(c.id) + '"]');
        if (!p) { res.missing.push(c.id); continue; }
        res.paths++;
        const d = p.getAttribute('d') || '';
        if (/NaN|Infinity|undefined/.test(d)) { res.nan.push(c.id); continue; }
        const nums = (d.match(/-?\d+(?:\.\d+)?/g) || []).map(Number);
        if (nums.length < 4) { res.missing.push(c.id); continue; }
        const a = dot(c.from.uid, c.from.port), b = dot(c.to.uid, c.to.port);
        const s = [nums[0], nums[1]], e = [nums[nums.length - 2], nums[nums.length - 1]];
        if (!a || !b) { res.mismatched.push({ id: c.id, err: 'porta sem ponto' }); continue; }
        const err = Math.max(Math.hypot(s[0] - a[0], s[1] - a[1]), Math.hypot(e[0] - b[0], e[1] - b[1]));
        res.maxErr = Math.max(res.maxErr, err);
        if (err > tol) res.mismatched.push({ id: c.id, err: Math.round(err * 10) / 10 });
      }
      return res;
    }"""
    return page.evaluate(js, {"cables": cables, "tol": tol})
