#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Modos endurecidos A/B/C da homologação do OnAirSimulator.

  A  validação isolada: perfil preparado com XP (atalho registrado no
     resultado) e exigência de pontuação EXATA quando a referência é
     elegível: 3 estrelas, mistakes=0, checklist completo, custo dentro da
     verba e da folga da 3ª estrela, XP/dinheiro conferidos pelo save.
  B  jogador real: carreira limpa (sem injetar XP/dinheiro). Se a fase ainda
     não está liberada, joga as fases anteriores pela UI até desbloquear e
     só então valida a fase alvo com a mesma pontuação exata.
  C  resistência: monta a referência, tenta encaixes errados (saída-saída e
     tipo incompatível), recarrega a página (bancada/cabos/erros persistem) e
     repete o teste (sem recompensa dobrada).

Todas as esperas são por CONDIÇÃO (ver ui_driver.py), nunca por tempo fixo.
"""
from __future__ import annotations

import json
import subprocess
from pathlib import Path

import ui_driver as ui

MODE_DOC = {
    "A": "validação isolada: perfil preparado (XP injetado), atalho registrado",
    "B": "jogador real: carreira limpa, sem XP/dinheiro injetados; desbloqueia jogando",
    "C": "resistência: encaixes errados, reload e repetição do teste",
}
DROP_SLACK = 90  # px: nearSpot ajusta a posição do card ao espaço livre mais próximo
ANCHORS = [(0.30, 0.18), (0.55, 0.18), (0.75, 0.30), (0.30, 0.45),
           (0.55, 0.45), (0.75, 0.60), (0.35, 0.70)]


def say(msg=""):
    print(msg, flush=True)


def type_of(uid):
    return uid.rsplit("#", 1)[0]


def _node(js, timeout=90):
    return subprocess.check_output(
        ["node", "--input-type=module", "-e", js], text=True, encoding="utf-8", timeout=timeout
    )


def _game_imports(root):
    """Imports do jogo na mesma ordem de avaliação que o navegador usa.

    briefings.js importa campaign-catalog-c31.js por EFEITO COLATERAL (apêndice
    de catálogo da C31: itens NDI/PoE/PTZ e a porta ctrl). Montar a lista à mão
    com equipment.js+graph.js esquece esses apêndices: o custo da bancada saía
    sem preço para itens que só existem depois do side effect. Importar
    briefings.js reproduz a construção real do catálogo e não exige manter uma
    lista paralela de módulos que desatualiza a cada fase nova.
    """
    uri = Path(root).resolve().as_uri()
    return (
        f"import {{ BRIEFINGS }} from {json.dumps(uri + '/src/data/briefings.js')};"
        f"import {{ CATALOG }} from {json.dumps(uri + '/src/data/equipment.js')};"
        f"import {{ REFERENCES }} from {json.dumps(uri + '/src/data/solutions.js')};"
        f"import {{ bill }} from {json.dumps(uri + '/src/engine/graph.js')};"
    )


def score_meta(root, pid):
    """Verba, custo da referência, folga da 3ª estrela, tolerância e venue."""
    js = (
        _game_imports(root)
        + f"const id = {json.dumps(pid)};"
        "const b = BRIEFINGS.find((x) => x.id === id);"
        "if (!b) throw new Error('fase desconhecida: ' + id);"
        "if (!REFERENCES[id]) throw new Error('fase sem solução de referência: ' + id);"
        "const ref = bill(CATALOG, REFERENCES[id]());"
        "const budget = b.budget ?? null;"
        "const efficiency = b.stars?.efficiency ?? 1.05;"
        "const mistakesTolerance = b.stars?.mistakes ?? 0;"
        "const venue = (b.venue ?? ['local-tomada', 'local-internet']).filter((k) => CATALOG[k]);"
        "console.log(JSON.stringify({ refTotal: ref.total, budget, efficiency,"
        " mistakesTolerance, venue, eligible: budget == null || ref.total <= budget }));"
    )
    return json.loads(_node(js))


def bench_bill(root, bench_state, out_dir, pid):
    """Custo exato da bancada salva (mesmo bill() do jogo, via node)."""
    out = Path(out_dir)
    out.mkdir(parents=True, exist_ok=True)
    tmp = out / f"bench-state-{pid}.json"
    tmp.write_text(json.dumps(bench_state, ensure_ascii=False), encoding="utf-8")
    js = (
        _game_imports(root)
        + "import { readFileSync } from 'node:fs';"
        + f"const s = JSON.parse(readFileSync({json.dumps(str(tmp))}, 'utf8'));"
        # Guarda contra lista manual desatualizada: todo tipo da bancada tem de
        # existir no catálogo construído como o jogo constrói.
        + "const missing = [...new Set((s.devices || []).map((d) => d.type).filter((t) => !CATALOG[t]))];"
        + "if (missing.length) throw new Error('tipos fora do catálogo do jogo: ' + missing.join(', '));"
        + "console.log(JSON.stringify(bill(CATALOG, s)));"
    )
    return json.loads(_node(js))


def wire_problems(w):
    p = []
    if w.get("nan"):
        p.append(f"cabos com NaN/Infinity: {w['nan'][:5]}")
    if w.get("missing"):
        p.append(f"cabos sem caminho no SVG: {w['missing'][:5]}")
    if w.get("mismatched"):
        p.append(f"cabos fora da porta: {w['mismatched'][:5]}")
    if w.get("paths") != w.get("cables"):
        p.append(f"caminhos desenhados {w.get('paths')} != cabos {w.get('cables')}")
    return p


def exact_problems(pid, stars, checklist, save_state, meta, cost, before, after):
    """Pontuação exata quando a referência é elegível (3 estrelas etc.)."""
    problems = []
    if meta.get("eligible", True):
        if stars != 3:
            problems.append(f"estrelas={stars} (exigido 3: referência elegível)")
    elif stars < 2:
        problems.append(f"estrelas={stars} (referência não elegível: mínimo 2 se no ar e na verba)")
    mistakes = int(save_state.get("mistakes") or 0)
    if mistakes != 0:
        problems.append(f"mistakes={mistakes} (exigido 0)")
    fails = [r["text"] for r in checklist if not r["ok"]]
    if fails:
        problems.append(f"checklist incompleto: {fails}")
    if cost is None:
        problems.append("custo da bancada indisponível")
    else:
        if meta.get("budget") is not None and cost > meta["budget"]:
            problems.append(f"custo {cost} acima da verba {meta['budget']}")
        if meta.get("refTotal") is not None and cost > meta["refTotal"] * meta["efficiency"]:
            problems.append(
                f"custo {cost} acima da folga da 3ª estrela "
                f"({meta['refTotal']} x {meta['efficiency']})"
            )
        prev = (before.get("phases") or {}).get(pid) or {"bestStars": 0, "bestProfit": 0, "plays": 0}
        gain_xp = max(0, 3 - int(prev.get("bestStars") or 0)) * 100
        profit = int(meta.get("budget") or 0) - cost
        gain_money = max(0, profit - int(prev.get("bestProfit") or 0))
        exp_xp = int(before.get("xp") or 0) + gain_xp
        exp_money = int(before.get("money") or 0) + gain_money
        if int(after.get("xp") or 0) != exp_xp:
            problems.append(f"XP no save {after.get('xp')} != esperado {exp_xp}")
        if int(after.get("money") or 0) != exp_money:
            problems.append(f"dinheiro no save {after.get('money')} != esperado {exp_money}")
        phase = (after.get("phases") or {}).get(pid) or {}
        if int(phase.get("bestStars") or 0) != max(3, int(prev.get("bestStars") or 0)):
            problems.append(f"bestStars no save {phase.get('bestStars')} != 3")
        if int(phase.get("plays") or 0) != int(prev.get("plays") or 0) + 1:
            problems.append(f"plays no save {phase.get('plays')} != {int(prev.get('plays') or 0) + 1}")
    return problems


# ---------------------------------------------------------------- montagem
def add_device(page, cfg, pid, typ, method="drag", timeout=6000):
    """Adiciona 1 equipamento (arrasto real; clique como alternativa)."""
    before = set(ui.bench_uids(page))
    n0 = len(before)
    item = ui.catalog_item(page, typ)
    how = method
    if method == "drag":
        ui.drag_catalog_item(page, item, ui.stage_drop_point(page))
        try:
            ui.wait_save(page, pid, f"s.devices.length > {n0}", f'equipamento "{typ}" arrastado', timeout)
        except ui.DriverError:
            how = "click"
    if how == "click":
        ui.catalog_item(page, typ).click()
        ui.wait_save(page, pid, f"s.devices.length > {n0}", f'equipamento "{typ}" por clique', timeout)
    new = [u for u in ui.bench_uids(page) if u not in before]
    if len(new) != 1:
        raise ui.DriverError(f'"{typ}": esperava 1 equipamento novo, achei {new}')
    return new[0], how


def remove_device(page, pid, uid, timeout=5000):
    n0 = len(ui.state(page, pid).get("devices") or [])
    page.locator(f'.dev[data-uid="{uid}"] .x').click()
    ui.wait_save(page, pid, f"s.devices.length === {n0 - 1}", f"remoção de {uid}", timeout)


def probe_catalog(page, cfg, pid, ref):
    """Testa os DOIS caminhos do catálogo: arrasto de verdade e clique."""
    types = [d["type"] for d in ref["devices"] if not d["fixed"]]
    out = {"catalogDrag": False, "catalogClick": False, "dropOffset": None}
    if not types:
        return out
    for i, how in enumerate(("drag", "click")):
        typ = types[i % len(types)]
        before = set(ui.bench_uids(page))
        n0 = len(before)
        item = ui.catalog_item(page, typ)
        target = ui.stage_drop_point(page)
        try:
            if how == "drag":
                ui.drag_catalog_item(page, item, target)
            else:
                item.click()
            ui.wait_save(page, pid, f"s.devices.length > {n0}", f"probe {how} de {typ}", 4000)
        except ui.DriverError:
            continue
        new = [u for u in ui.bench_uids(page) if u not in before]
        if len(new) == 1:
            out["catalogDrag" if how == "drag" else "catalogClick"] = True
            if how == "drag":
                pos = ui.device_pos(page, new[0])
                bx, by = ui.board_origin(page)
                exp = (target[0] - bx, target[1] - by)
                out["dropOffset"] = round(((pos["x"] - exp[0]) ** 2 + (pos["y"] - exp[1]) ** 2) ** 0.5, 1)
            remove_device(page, pid, new[0])
    return out


def mount_reference(page, cfg, pid, ref):
    """Monta a referência REAPROVEITANDO o que já está na bancada.

    Cada item da referência é associado ao uid REAL já presente no DOM (fixos do
    venue ou itens comprados antes de um reload), do mesmo tipo e ainda sem par;
    só o que falta é comprado no catálogo. A conta antiga de "novo" olhava só os
    fixos já consumidos: um fixo do venue fora da referência (ex. tomada da C10)
    entrava junto com o item recém-arrastado e o caso falhava com
    "esperava 1 equipamento novo". Fixos vêm primeiro para um item comprado
    nunca "roubar" o lugar do fixo do mesmo tipo.
    """
    by_type = {}
    for u in ui.bench_uids(page):
        by_type.setdefault(type_of(u), []).append(u)
    mapping, used = {}, set()
    stats = {"added": 0, "addsByDrag": 0, "addsByClick": 0, "reused": 0}

    def take(typ):
        return next((u for u in by_type.get(typ, []) if u not in used), None)

    fixed = [d for d in ref["devices"] if d["fixed"]]
    loose = [d for d in ref["devices"] if not d["fixed"]]
    missing_fixed = []
    for d in fixed:
        cand = take(d["type"])
        if cand is None:
            missing_fixed.append(d["type"])
            continue
        mapping[d["uid"]] = cand
        used.add(cand)
        stats["reused"] += 1
    if missing_fixed:
        saved = [x.get("uid") for x in (ui.state(page, pid).get("devices") or [])]
        modais = {m: page.locator(f"#{m}.show").count() for m in ("fases", "brief", "result")}
        raise ui.DriverError(
            "fixo obrigatório do local ausente na bancada: "
            + ", ".join(sorted(set(missing_fixed)))
            + f"; pid={pid}; dom={ui.bench_uids(page)}; save={saved}; modais={modais}; "
            "itens fixos não são vendidos no catálogo (só vêm do venue): o save "
            "desta fase perdeu o fixo do local ou o venue não o declara; "
            + ui.summary(page, pid)
        )
    for i, d in enumerate(loose):
        typ = d["type"]
        cand = take(typ)
        if cand is not None:  # reload parcial: já comprado, não compra de novo
            mapping[d["uid"]] = cand
            used.add(cand)
            stats["reused"] += 1
            continue
        # distribui os pontos de soltura para a bancada não espalhar demais
        fx, fy = ANCHORS[i % len(ANCHORS)]
        item = ui.catalog_item(page, typ)
        before = set(ui.bench_uids(page))
        n0 = len(before)
        ui.drag_catalog_item(page, item, ui.stage_drop_point(page, fx, fy))
        how = "drag"
        try:
            ui.wait_save(page, pid, f"s.devices.length > {n0}", f'equipamento "{typ}" arrastado', 5000)
        except ui.DriverError:
            how = "click"
            ui.catalog_item(page, typ).click()
            ui.wait_save(page, pid, f"s.devices.length > {n0}", f'equipamento "{typ}" por clique', 5000)
        new = [u for u in ui.bench_uids(page) if u not in before]
        if len(new) != 1:
            raise ui.DriverError(f'"{typ}": esperava 1 equipamento novo, achei {new}')
        mapping[d["uid"]] = new[0]
        used.add(new[0])
        by_type.setdefault(typ, []).append(new[0])
        stats["added"] += 1
        stats["addsByDrag" if how == "drag" else "addsByClick"] += 1
    return mapping, stats


def connect_one(page, pid, src, dst):
    """Liga um cabo pela UI; devolve 'drag' ou 'click'."""
    n0 = len(ui.state(page, pid).get("cables") or [])
    a_loc = ui.port_locator(page, *src)
    b_loc = ui.port_locator(page, *dst)
    if a_loc.count() == 0:
        raise ui.DriverError(f"porta de saída não existe: {src[0]} / {src[1]}")
    if b_loc.count() == 0:
        raise ui.DriverError(f"porta de entrada não existe: {dst[0]} / {dst[1]}")
    a_loc.first.scroll_into_view_if_needed()
    a = ui.port_center(page, *src)
    b = ui.port_center(page, *dst)  # sem rolar: só aproveita se já estiver na tela
    if a and b and ui.inside_stage(page, a) and ui.inside_stage(page, b):
        ui.drag_ports(page, a, b)
        try:
            ui.wait_save(page, pid, f"s.cables.length === {n0 + 1}", "cabo por arrasto", 4000)
            return "drag"
        except ui.DriverError:
            pass  # cai para o clique
    ui.click_ports(page, a_loc.first, b_loc.first)
    ui.wait_save(page, pid, f"s.cables.length === {n0 + 1}", "cabo por clique", 6000)
    return "click"


def connect_all(page, cfg, pid, ref, mapping):
    stats = {"connected": 0, "drag": 0, "click": 0}
    for i, c in enumerate(ref["cables"], 1):
        src = (mapping[c["from"]["uid"]], c["from"]["port"])
        dst = (mapping[c["to"]["uid"]], c["to"]["port"])
        try:
            how = connect_one(page, pid, src, dst)
        except ui.DriverError as exc:
            raise ui.DriverError(f"cabo {i}/{len(ref['cables'])} ({c.get('type')}): {exc}") from exc
        stats["connected"] += 1
        stats[how] += 1
        if i % 10 == 0:
            say(f"   cabos: {i}/{len(ref['cables'])}")
    return stats


def reposition_connected_card(page, cfg, pid):
    """Move um card conectado e confere: cabos ligados, sem NaN, sem salto."""
    s = ui.state(page, pid)
    cables = s.get("cables") or []
    if not cables:
        return {"skipped": "sem cabos"}
    count = {}
    for c in cables:
        for end in (c["from"], c["to"]):
            count[end["uid"]] = count.get(end["uid"], 0) + 1
    uid = max(count, key=count.get)
    port = next(
        (e["port"] for c in cables for e in (c["from"], c["to"]) if e["uid"] == uid), None
    )
    page.locator(f'.dev[data-uid="{uid}"] .hd').first.scroll_into_view_if_needed()
    pos0 = ui.device_pos(page, uid)
    p0 = ui.port_center(page, uid, port)
    dx = -100 if pos0["x"] > 1400 else 100
    dy = -80 if pos0["y"] > 1200 else 80
    ui.drag_card(page, uid, dx, dy)
    nan_mid = ui.wire_nan(page)
    pos_drag = ui.device_pos(page, uid)
    page.mouse.up()
    ui.wait_save(
        page, pid,
        f"(s.devices.find(d => d.uid === {json.dumps(uid)}) || {{}}).x === {pos_drag['x']} && "
        f"(s.devices.find(d => d.uid === {json.dumps(uid)}) || {{}}).y === {pos_drag['y']}",
        "posição do card salva", 5000,
    )
    pos1 = ui.device_pos(page, uid)
    p1 = ui.port_center(page, uid, port)
    cables_after = ui.state(page, pid).get("cables") or []
    wires = ui.check_wires(page, cables_after)
    dc = (pos1["x"] - pos0["x"], pos1["y"] - pos0["y"])
    dp = (round(p1[0] - p0[0], 1), round(p1[1] - p0[1], 1)) if p0 and p1 else None
    problems = []
    if dc == (0, 0):
        problems.append("card não se moveu")
    if dp is None:
        problems.append("porta sem ponto após o arrasto")
    elif abs(dp[0] - dc[0]) > 1 or abs(dp[1] - dc[1]) > 1:
        problems.append(f"porta saltou: card={dc} porta={dp}")
    if len(cables_after) != len(cables):
        problems.append(f"cabos mudaram: {len(cables)} -> {len(cables_after)}")
    if nan_mid:
        problems.append(f"NaN durante o arrasto: {nan_mid[:5]}")
    problems += wire_problems(wires)
    return {
        "uid": uid, "from": [pos0["x"], pos0["y"]], "to": [pos1["x"], pos1["y"]],
        "cardDelta": list(dc), "portDelta": list(dp) if dp else None,
        "cables": len(cables_after), "maxErr": round(wires["maxErr"], 2),
        "nanMid": nan_mid, "problems": problems,
    }


# ---------------------------------------------------------------- execução de uma fase
class ModeRun:
    def __init__(self, browser, cfg, pid, mode, positive_ids=()):
        self.browser, self.cfg, self.pid, self.mode = browser, cfg, pid, mode
        self.positive_ids = list(positive_ids)
        self.qa = cfg.qa
        self.out = Path(cfg.out)
        self.errors = []
        self.ctx = self.page = None
        self.ref = self.meta = None
        self.res = {
            "phase": pid, "variant": "P", "mode": mode, "key": pid, "ok": False,
            "pass": False, "checklist": "", "fails": [], "stars": "", "result": "",
            "mistakes": 0, "errors": self.errors, "devices": 0, "added": 0,
            "cables": 0, "cablesRef": 0, "cost": None, "refCost": None,
            "budget": None, "shortcut": None, "interactions": {}, "drag": {},
            "wires": {}, "problems": [],
        }

    # -- utilidades
    def shot(self, suffix=""):
        try:
            self.out.mkdir(parents=True, exist_ok=True)
            self.page.screenshot(path=str(self.out / f"{self.pid}-{self.mode}{suffix}.png"))
        except Exception:
            pass

    def log(self, msg):
        say(f"   {msg}")

    # -- fluxo principal
    def run(self):
        try:
            # Dados da fase primeiro: o venue esperado entra na prontidão da UI.
            self.ref = self.qa.read_phase_data(self.cfg.root, self.pid)
            self.meta = score_meta(self.cfg.root, self.pid)
            self.res.update(
                devicesRef=len(self.ref["devices"]), cablesRef=len(self.ref["cables"]),
                refCost=self.meta["refTotal"], budget=self.meta["budget"],
                efficiency=self.meta["efficiency"],
                mistakesTolerance=self.meta["mistakesTolerance"],
                eligible=self.meta["eligible"],
            )
            self.ctx, self.page = ui.open_context(
                self.browser, self.cfg.base, self.mode, self.cfg.xp, self.errors
            )
            if self.mode == "B":
                self.res["shortcut"] = {
                    "profile": "real-player", "injected": [], "chain": [],
                    "note": "carreira limpa; XP/dinheiro só do jogo (--xp ignorado)",
                }
                self.chain = self.unlock()
                self.res["shortcut"]["chain"] = self.chain
            else:
                self.res["shortcut"] = {
                    "profile": "prepared", "xp": self.cfg.xp, "money": 0,
                    "injected": ["xp"],
                    "note": "perfil preparado com XP para desbloquear a fase (dinheiro não injetado)",
                }
                if not ui.open_phase(self.page, self.pid, expected_fixed=self.meta.get("venue") or ()):
                    raise ui.DriverError(f"fase {self.pid} não liberada na tela de fases")
            say(
                f"   referência: {len(self.ref['devices'])} equipamentos, {len(self.ref['cables'])} cabos; "
                f"custo ref={self.meta['refTotal']} verba={self.meta['budget']} "
                f"folga x{self.meta['efficiency']} tolerância={self.meta['mistakesTolerance']}"
            )
            if self.mode == "C":
                self.resistance()
            else:
                self.positive(probe=self.mode == "A", reposition=True)
        except (self.qa.QAError, ui.DriverError) as exc:
            self.res["error"] = str(exc)
            self.log(f"FALHA: {exc}")
            self.shot("-falha")
        finally:
            if self.ctx:
                self.ctx.close()
        self.res["pass"] = bool(self.res.get("ok"))
        return self.res

    def unlock(self):
        """Modo B: joga as fases anteriores até a alvo liberar. Devolve a cadeia."""
        ids = self.positive_ids
        idx = ids.index(self.pid) if self.pid in ids else -1
        chain, i = [], idx - 1
        while True:
            if ui.open_phase(self.page, self.pid, expected_fixed=self.meta.get("venue") or ()):
                ui.settle_onboarding(self.page)
                return chain
            if i < 0:
                raise ui.DriverError(f"{self.pid} continua bloqueada sem fase anterior jogável")
            prereq = ids[i]
            i -= 1
            if not ui.open_phase(self.page, prereq):
                raise ui.DriverError(f"pré-requisito {prereq} não liberado")
            if ui.settle_onboarding(self.page):
                say("   onboarding: tutorial de carreira nova encerrado pela UI (Sair)")
            say(f"   desbloqueio: jogando {prereq} (carreira limpa, sem injeção)")
            sub = play_reference(self.page, self.cfg, prereq)
            if sub["problems"]:
                raise ui.DriverError(f"pré-requisito {prereq}: {'; '.join(sub['problems'])}")
            chain.append(sub)
            ui.close_result(self.page)

    def positive(self, probe=False, reposition=False):
        page, cfg, pid = self.page, self.cfg, self.pid
        if probe:
            self.res["interactions"].update(probe_catalog(page, cfg, pid, self.ref))
            self.log(f"probe catálogo: {self.res['interactions']}")
        mapping, stats = mount_reference(page, cfg, pid, self.ref)
        self.res.update(added=stats["added"], reused=stats["reused"], devices=len(ui.bench_uids(page)))
        self.res["drag"].update(addsByDrag=stats["addsByDrag"], addsByClick=stats["addsByClick"])
        self.log(
            f"equipamentos: {self.res['devices']} (reusados={stats['reused']} "
            f"arrasto={stats['addsByDrag']} clique={stats['addsByClick']})"
        )
        conn = connect_all(page, cfg, pid, self.ref, mapping)
        self.res["cables"] = conn["connected"]
        self.res["interactions"].update(cableDrag=conn["drag"], cableClick=conn["click"])
        self.log(f"cabos: {conn['connected']} (arrasto={conn['drag']} clique={conn['click']})")
        if reposition:
            self.res["drag"]["card"] = reposition_connected_card(page, cfg, pid)
            self.log(f"card movido: {self.res['drag']['card']}")
        checklist = ui.read_checklist(page)
        self.res["checklist"] = f"{sum(1 for r in checklist if r['ok'])}/{len(checklist)}"
        self.res["fails"] = [r["text"] for r in checklist if not r["ok"]]
        save_state = ui.state(page, pid)
        self.res["wires"] = ui.check_wires(page, save_state.get("cables") or [])
        before = ui.career(page)
        stars, body = ui.open_result_and_read(page)
        after = ui.career(page)
        cost = bench_bill(cfg.root, save_state, self.out, pid)["total"]
        self.res.update(stars=stars, result=" ".join(body.split())[:400], mistakes=int(save_state.get("mistakes") or 0), cost=cost)
        self.res["career"] = {"before": before, "after": after}
        problems = exact_problems(pid, stars, checklist, save_state, self.meta, cost, before, after)
        problems += wire_problems(self.res["wires"])
        card = self.res["drag"].get("card") or {}
        problems += card.get("problems") or []
        probe_info = self.res["interactions"]
        if probe and not probe_info.get("catalogDrag"):
            problems.append("catálogo não aceitou arrasto real (caiu para clique)")
        if probe and not probe_info.get("catalogClick"):
            problems.append("catálogo não aceitou clique")
        if probe and probe_info.get("dropOffset") is not None and probe_info["dropOffset"] > DROP_SLACK:
            problems.append(f"card caiu a {probe_info['dropOffset']}px do ponteiro (>{DROP_SLACK})")
        self.res["problems"] = problems
        self.res["ok"] = not problems
        self.shot()
        self.log(
            f"{'OK' if self.res['ok'] else 'FALHA'} estrelas={stars} mistakes={self.res['mistakes']} "
            f"checklist={self.res['checklist']} custo={cost} ref={self.meta['refTotal']} verba={self.meta['budget']}"
        )
        for p in problems:
            self.log(f"   problema: {p}")
        ui.close_result(page)

    def resistance(self):
        page, cfg, pid = self.page, self.cfg, self.pid
        problems = []
        mapping, stats = mount_reference(page, cfg, pid, self.ref)
        conn = connect_all(page, cfg, pid, self.ref, mapping)
        self.res.update(added=stats["added"], devices=len(ui.bench_uids(page)), cables=conn["connected"])
        checklist = ui.read_checklist(page)
        self.res["checklist"] = f"{sum(1 for r in checklist if r['ok'])}/{len(checklist)}"
        self.res["fails"] = [r["text"] for r in checklist if not r["ok"]]
        s0 = ui.state(page, pid)
        n_dev, n_cab, m0 = len(s0["devices"]), len(s0["cables"]), int(s0.get("mistakes") or 0)
        wrong = wrong_attempts(page, cfg, pid)
        s1 = ui.state(page, pid)
        self.res["wrong"] = wrong
        self.log(f"encaixes errados: {wrong}")
        if len(s1.get("cables") or []) != n_cab:
            problems.append(f"erro aceito virou cabo: {n_cab} -> {len(s1.get('cables') or [])}")
        if int(s1.get("mistakes") or 0) != m0 + wrong["mistakes"]:
            problems.append(f"mistakes {s1.get('mistakes')} != {m0} + {wrong['mistakes']}")
        if not wrong["attempts"]:
            problems.append("sem par de portas para testar encaixe errado")

        page.reload(wait_until="domcontentloaded")
        page.wait_for_selector(".top", timeout=15000)
        ui.wait_ui(page, f"document.querySelectorAll('#board .dev').length === {n_dev}", "bancada restaurada após reload", 15000)
        ui.wait_ui(page, f"document.querySelectorAll('#wires path[data-cable]').length === {n_cab}", "cabos restaurados após reload", 15000)
        s2 = ui.state(page, pid)
        self.res["reload"] = {
            "devices": len(s2.get("devices") or []), "cables": len(s2.get("cables") or []),
            "mistakes": int(s2.get("mistakes") or 0), "expectedMistakes": int(s1.get("mistakes") or 0),
        }
        self.log(f"reload: {self.res['reload']}")
        if int(s2.get("mistakes") or 0) != int(s1.get("mistakes") or 0):
            problems.append("mistakes não sobreviveram ao reload")
        if len(s2.get("devices") or []) != n_dev or len(s2.get("cables") or []) != n_cab:
            problems.append("bancada/cabos não sobreviveram ao reload")
        wires = ui.check_wires(page, s2.get("cables") or [])
        self.res["wires"] = wires
        problems += wire_problems(wires)

        mistakes = int(s2.get("mistakes") or 0)
        expected_stars = 3 if mistakes <= self.meta["mistakesTolerance"] else 2
        before = ui.career(page)
        stars1, _ = ui.open_result_and_read(page)
        after1 = ui.career(page)
        self.res["stars"] = stars1
        self.res["mistakes"] = mistakes
        self.log(f"teste após reload: estrelas={stars1} (esperado {expected_stars})")
        if stars1 != expected_stars:
            problems.append(f"estrelas após reload={stars1} != esperado {expected_stars}")
        ui.close_result(page)
        stars2, _ = ui.open_result_and_read(page)
        after2 = ui.career(page)
        plays1 = ((after1.get("phases") or {}).get(pid) or {}).get("plays")
        plays2 = ((after2.get("phases") or {}).get(pid) or {}).get("plays")
        self.res["repeat"] = {
            "stars": [stars1, stars2], "xp": [after1.get("xp"), after2.get("xp")],
            "money": [after1.get("money"), after2.get("money")], "plays": [plays1, plays2],
        }
        self.log(f"repetição: {self.res['repeat']}")
        if stars2 != stars1:
            problems.append(f"repetição mudou a nota: {stars1} -> {stars2}")
        if after2.get("xp") != after1.get("xp") or after2.get("money") != after1.get("money"):
            problems.append("repetição dobrou a recompensa (XP/dinheiro)")
        if plays2 != (plays1 or 0) + 1:
            problems.append(f"plays na repetição {plays2} != {plays1} + 1")
        ui.close_result(page)
        self.res["problems"] = problems
        self.res["ok"] = not problems
        self.shot()
        for p in problems:
            self.log(f"   problema: {p}")


def play_reference(page, cfg, pid):
    """Joga a fase de referência (modo B, cadeia de desbloqueio) e devolve um resumo."""
    qa = cfg.qa
    ref = qa.read_phase_data(cfg.root, pid)
    meta = score_meta(cfg.root, pid)
    mapping, _ = mount_reference(page, cfg, pid, ref)
    connect_all(page, cfg, pid, ref, mapping)
    checklist = ui.read_checklist(page)
    save_state = ui.state(page, pid)
    before = ui.career(page)
    stars, _ = ui.open_result_and_read(page)
    after = ui.career(page)
    cost = bench_bill(cfg.root, save_state, Path(cfg.out), pid)["total"]
    problems = exact_problems(pid, stars, checklist, save_state, meta, cost, before, after)
    say(
        f"   {pid}: estrelas={stars} mistakes={save_state.get('mistakes')} "
        f"custo={cost}/{meta['budget']} xp={after.get('xp')} dinheiro={after.get('money')}"
    )
    return {
        "phase": pid, "stars": stars, "mistakes": int(save_state.get("mistakes") or 0),
        "cost": cost, "budget": meta["budget"], "xp": after.get("xp"),
        "money": after.get("money"), "problems": problems,
    }


def wrong_attempts(page, cfg, pid):
    """Tenta encaixes errados e confere que o jogo recusa e conta o erro."""
    s = ui.state(page, pid)
    used = set()
    for c in s.get("cables") or []:
        for end in (c["from"], c["to"]):
            used.add((end["uid"], end["port"]))
    ports = page.eval_on_selector_all(
        ".port",
        "els => els.map(e => ({ uid: e.dataset.uid, port: e.dataset.port,"
        " type: e.dataset.type, dir: e.dataset.dir }))",
    )
    free = [p for p in ports if (p["uid"], p["port"]) not in used]
    outs = [p for p in free if p["dir"] == "out"]
    ins = [p for p in free if p["dir"] == "in"]
    pairs = []
    a = next((p for p in outs if any(q["type"] == p["type"] and q["uid"] != p["uid"] for q in outs)), None)
    b = next((q for q in outs if a and q["type"] == a["type"] and q["uid"] != a["uid"]), None)
    if a and b:
        pairs.append(("dir", a, b))
    a2 = next((p for p in outs if any(q["type"] != p["type"] and q["uid"] != p["uid"] for q in ins)), None)
    b2 = next((q for q in ins if a2 and q["type"] != a2["type"] and q["uid"] != a2["uid"]), None)
    if a2 and b2:
        pairs.append(("type", a2, b2))
    done, attempts = 0, []
    for kind, pa, pb in pairs:
        before = int(ui.state(page, pid).get("mistakes") or 0)
        try:
            la = ui.port_locator(page, pa["uid"], pa["port"])
            lb = ui.port_locator(page, pb["uid"], pb["port"])
            ui.click_ports(page, la.first, lb.first)
            ui.wait_save(page, pid, f"(s.mistakes || 0) > {before}", f"erro de conexão contado ({kind})", 4000)
            done += 1
            attempts.append({"kind": kind, "from": pa, "to": pb, "counted": True})
        except ui.DriverError:
            attempts.append({"kind": kind, "from": pa, "to": pb, "counted": False})
    return {"mistakes": done, "attempts": attempts}


# ---------------------------------------------------------------- entrada do runner
def run_mode_case(browser, cfg, pid, mode, positive_ids=()):
    say(f"\n=== {pid} [modo {mode}] {MODE_DOC.get(mode, '')} ===")
    return ModeRun(browser, cfg, pid, mode, positive_ids).run()
