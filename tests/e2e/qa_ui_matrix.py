"""Matriz A-F das 47 fases jogada pela interface real (Playwright).

Para cada fase:
  A) solução de referência montada pela UI (catálogo, arrasto de posição, cabos por clique nas portas)
  B) bancada incompleta (sem equipamentos do jogador) -> teste deve falhar
  C) equipamento obrigatório ausente -> teste deve falhar
  D) desconexão de cabo essencial -> teste deve falhar
  E) recuperação (desfazer/religar) -> teste deve passar de novo
  F) persistência/continuidade (reload, bancada e carreira salvas) -> teste passa
Uso: QA_PORT=8099 python tests/e2e/qa_ui_matrix.py
Somente o desbloqueio da carreira (xp) é semeado no localStorage; a bancada é montada
exclusivamente pelos controles da interface.
"""
import json, os, sys, time, subprocess
from playwright.sync_api import sync_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
PORT = os.environ.get('QA_PORT', '8099')
BASE = f'http://127.0.0.1:{PORT}'
OUT = os.path.join(ROOT, 'qa-ui-matrix.json')

FIXED_HINT = {'local-tomada', 'local-tomada-palco', 'local-internet'}


def add_device(pg, typ, tab_state=None):
    # Lê a aba ativa de verdade no DOM (o estado local pode estar defasado após remoções).
    equip = pg.evaluate("() => document.getElementById('tabEquip')?.getAttribute('aria-selected') === 'true'")
    if not equip:
        pg.evaluate("document.getElementById('tabEquip')?.click()")
        pg.wait_for_timeout(15)
    if pg.locator(f'#cat .item[data-add="{typ}"]').count() == 0:
        pg.evaluate("document.getElementById('tabTeam')?.click()")
        pg.wait_for_timeout(15)
    if pg.locator(f'#cat .item[data-add="{typ}"]').count() == 0:
        pg.evaluate("document.getElementById('tabEquip')?.click()")
        return False
    pg.evaluate("(t)=>document.querySelector('#cat .item[data-add='+JSON.stringify(t)+']')?.click()", typ)
    pg.wait_for_timeout(12)
    return True


def connect(pg, a, ap, b, bp):
    sa = f'.port[data-uid="{a}"][data-port="{ap}"]'
    sb = f'.port[data-uid="{b}"][data-port="{bp}"]'
    if pg.locator(sa).count() == 0 or pg.locator(sb).count() == 0:
        return False
    la, lb = pg.locator(sa).first, pg.locator(sb).first
    la.dispatch_event('pointerdown', {'pointerId': 1, 'button': 0, 'clientX': 10, 'clientY': 10})
    la.dispatch_event('pointerup', {'pointerId': 1, 'button': 0, 'clientX': 10, 'clientY': 10})
    lb.dispatch_event('pointerdown', {'pointerId': 1, 'button': 0, 'clientX': 20, 'clientY': 20})
    pg.wait_for_timeout(10)
    return True


def counts(pg):
    return pg.evaluate("() => ({devs: document.querySelectorAll('#board .dev').length, wires: document.querySelectorAll('#wires path[data-cable]').length})")


def run_test(pg):
    pg.evaluate("document.getElementById('bTest')?.click()")
    try:
        pg.wait_for_function("() => !!document.querySelector('#result.show')", timeout=5000)
    except Exception:
        return {'shown': False, 'stars': 0, 'no': True, 'body': 'resultado nao apareceu'}
    pg.wait_for_timeout(80)
    r = pg.evaluate("""() => {
      const t = document.getElementById('rT');
      return {shown: true, cls: t?.className || '', text: t?.textContent || '',
              stars: document.querySelectorAll('#resBody .stars .star.on').length,
              body: (document.getElementById('resBody')?.innerText || '').slice(0, 400)};
    }""")
    r['no'] = ('no' in (r.get('cls') or '').split()) or r['stars'] == 0
    pg.evaluate("document.getElementById('rClose')?.click()")
    pg.wait_for_timeout(60)
    return r


def phase_info(pg, pid):
    return pg.evaluate("""async (id) => {
      const sol = await import('/src/data/solutions.js');
      const bre = await import('/src/data/briefings.js');
      const eq = await import('/src/data/equipment.js');
      const b = bre.BRIEFINGS.find(x => x.id === id);
      const s = sol.REFERENCES[id]();
      const fixed = new Set(eq.EQUIPMENT.filter(e => e.fixed).map(e => e.id));
      const cat = eq.CATALOG;
      let required = null;
      for (const r of b.requirements) {
        const role = r.check && r.check.role;
        if (!role) continue;
        const d = s.devices.find(x => !fixed.has(x.type) && (cat[x.type].roles || []).includes(role));
        if (d) { required = d.uid; break; }
      }
      if (!required) required = (s.devices.find(x => !fixed.has(x.type)) || {}).uid || null;
      return {id: b.id, title: b.title.pt, devices: s.devices, cables: s.cables,
              fixed: [...fixed], required, venue: b.venue};
    }""", pid)


def mount(pg, info, tab_state):
    ref_devs, ref_cables = info['devices'], info['cables']
    fixed = set(info['fixed'])
    added = 0
    fails = []
    for d in ref_devs:
        if d['type'] in fixed:
            continue
        ok = add_device(pg, d['type'], tab_state)
        if not ok:
            fails.append(d['type'])
        else:
            added += 1
    pg.wait_for_timeout(80)
    # Mapa ref-uid -> uid da UI por ordem de ocorrência de cada tipo.
    dom = pg.evaluate("""() => [...document.querySelectorAll('#board .dev')].map(el => el.dataset.uid)""")
    by_type_dom = {}
    for u in dom:
        t = u.split('#')[0]
        by_type_dom.setdefault(t, []).append(u)
    by_type_ref = {}
    for d in ref_devs:
        by_type_ref.setdefault(d['type'], []).append(d['uid'])
    uidmap = {}
    for t, ru in by_type_ref.items():
        du = by_type_dom.get(t, [])
        for i, r in enumerate(ru):
            if i < len(du):
                uidmap[r] = du[i]
    # Posicionar um equipamento com arrasto real na bancada (posição via UI).
    pos_ok = False
    first = next((uidmap[d['uid']] for d in ref_devs if d['type'] not in fixed and d['uid'] in uidmap), None)
    if first:
        pg.evaluate("(u) => { const el = document.querySelector('.dev[data-uid=\"'+CSS.escape(u)+'\"]'); el?.scrollIntoView({block:'center', inline:'center'}); }", first)
        pg.wait_for_timeout(350)
        hd = pg.locator(f'.dev[data-uid="{first}"] .hd')
        if hd.count():
            before = pg.evaluate("(u) => { const el=document.querySelector('.dev[data-uid=\"'+CSS.escape(u)+'\"]'); return el ? [el.offsetLeft, el.offsetTop] : null; }", first)
            bb = hd.first.bounding_box()
            if bb:
                mx, my = bb['x'] + bb['width'] / 2, bb['y'] + bb['height'] / 2
                pg.mouse.move(mx, my)
                pg.mouse.down()
                pg.mouse.move(mx + 36, my + 22, steps=5)
                pg.mouse.up()
                pg.wait_for_timeout(80)
            after = pg.evaluate("(u) => { const el=document.querySelector('.dev[data-uid=\"'+CSS.escape(u)+'\"]'); return el ? [el.offsetLeft, el.offsetTop] : null; }", first)
            pos_ok = bool(before and after and (before[0] != after[0] or before[1] != after[1]))
    # Cabos: clique nas portas (seleção de porta + encaixe) na ordem da referência.
    cables_ok = 0
    for c in ref_cables:
        fu, tu = uidmap.get(c['from']['uid']), uidmap.get(c['to']['uid'])
        if not fu or not tu:
            fails.append(f"map:{c['from']['uid']}->{c['to']['uid']}")
            continue
        if connect(pg, fu, c['from']['port'], tu, c['to']['port']):
            cables_ok += 1
        else:
            fails.append(f"port:{c['from']['port']}:{c['to']['port']}")
    pg.wait_for_timeout(80)
    c = counts(pg)
    return {'added': added, 'expected_devs': len(ref_devs), 'cables_ok': cables_ok, 'expected_cables': len(ref_cables),
            'dom_devs': c['devs'], 'dom_wires': c['wires'], 'positioned': pos_ok, 'fails': fails, 'uidmap': uidmap}


def undo_device(pg, uid, info, str_uid, uidmap0):
    # Primeiro tenta o Desfazer do aviso; se expirou, remonta o equipamento e seus cabos pela UI.
    if pg.evaluate("() => { const t=document.getElementById('toast'); return !!t && t.classList.contains('show'); }"):
        pg.evaluate("document.getElementById('tAct')?.click()")
        pg.wait_for_timeout(80)
    restored = pg.evaluate("(u) => !!document.querySelector('.dev[data-uid=\"'+CSS.escape(u)+'\"]')", uid)
    if restored:
        return True, 'undo'
    tab_state = {'tab': 'equip'}
    typ = next((d['type'] for d in info['devices'] if d['uid'] == str_uid), None)
    if not typ:
        return False, 'type?'
    before_ids = set(pg.evaluate("() => [...document.querySelectorAll('#board .dev')].map(el => el.dataset.uid)"))
    add_device(pg, typ, tab_state)
    pg.wait_for_timeout(80)
    dom = pg.evaluate("() => [...document.querySelectorAll('#board .dev')].map(el => el.dataset.uid)")
    new_ids = [u for u in dom if u not in before_ids]
    if not new_ids:
        return False, 'readd failed'
    new_uid = new_ids[-1]
    uidmap = dict(uidmap0); uidmap[str_uid] = new_uid
    for c in info['cables']:
        if c['from']['uid'] == str_uid or c['to']['uid'] == str_uid:
            connect(pg, uidmap[c['from']['uid']], c['from']['port'], uidmap[c['to']['uid']], c['to']['port'])
    pg.wait_for_timeout(80)
    return True, 'remounted'


def remove_wire(pg, idx):
    """Clica no ponto médio do traço do cabo de índice idx (clique real na UI)."""
    return pg.evaluate("""(i) => {
      const paths = [...document.querySelectorAll('#wires path[data-cable]')];
      const p = paths[i]; if (!p) return false;
      const len = p.getTotalLength(); const pt = p.getPointAtLength(len / 2);
      const m = p.getScreenCTM(); const q = new DOMPoint(pt.x, pt.y).matrixTransform(m);
      p.dispatchEvent(new MouseEvent('click', {bubbles:true, cancelable:true, clientX:q.x, clientY:q.y}));
      return true;
    }""", idx)


def main():
    res = {'base': BASE, 'started': time.strftime('%Y-%m-%dT%H:%M:%S'), 'phases': {}}
    try:
        res['commit'] = subprocess.check_output(['git', '-C', ROOT, 'rev-parse', '--short', 'HEAD'], text=True).strip()
    except Exception:
        res['commit'] = None
    errors = []
    with sync_playwright() as p:
        b = p.chromium.launch()
        ctx = b.new_context(locale='pt-BR', viewport={'width': 1600, 'height': 1000})
        pg = ctx.new_page()
        pg.set_default_timeout(6000)
        pg.on('pageerror', lambda e: errors.append(str(e)))
        pg.goto(BASE + '/index.html'); pg.wait_for_timeout(500)
        seed = '{"version":2,"xp":99999999,"money":0,"cards":3,"phases":{}}'
        pg.evaluate("(s)=>localStorage.setItem('onair-carreira-v1', s)", seed)
        pg.reload(); pg.wait_for_timeout(700)
        pg.evaluate("document.querySelectorAll('.modal.show').forEach(m=>m.classList.remove('show'))")
        ids = pg.evaluate("""async () => { const m = await import('/src/data/briefings.js'); return m.BRIEFINGS.map(b => b.id); }""")
        res['phase_count'] = len(ids)
        tab_state = {'tab': 'equip'}
        for n, pid in enumerate(ids, 1):
            t0 = time.time()
            rec = {'index': n}
            err0 = len(errors)
            try:
                # Início pela home -> tela de fases -> selecionar a fase -> briefing.
                pg.evaluate("document.getElementById('bFases')?.click()"); pg.wait_for_timeout(160)
                card = pg.locator(f'[data-play="{pid}"]')
                rec['unlocked'] = card.count() > 0
                if not rec['unlocked']:
                    rec['error'] = 'fase bloqueada na carreira semeada'
                    res['phases'][pid] = rec; continue
                card.first.evaluate("el => el.click()"); pg.wait_for_timeout(180)
                rec['briefing_open'] = pg.locator('#brief.show').count() > 0
                if rec['briefing_open']:
                    pg.evaluate("document.getElementById('bStart')?.click()"); pg.wait_for_timeout(160)
                # Limpa a bancada da fase (mantém os pontos fixos do local).
                pg.evaluate("document.getElementById('bReset')?.click()"); pg.wait_for_timeout(120)
                info = phase_info(pg, pid)
                rec['title'] = info['title']
                rec['venue'] = info['venue']
                rec['ref_devices'] = len(info['devices']); rec['ref_cables'] = len(info['cables'])
                # A) solução correta
                m = mount(pg, info, tab_state)
                rec['A_mount'] = {k: m[k] for k in ('added', 'expected_devs', 'cables_ok', 'expected_cables', 'dom_devs', 'dom_wires', 'positioned', 'fails')}
                tr = run_test(pg)
                rec['A_pass'] = bool(tr['shown'] and not tr['no'] and tr['stars'] > 0)
                rec['A_stars'] = tr.get('stars', 0)
                if not rec['A_pass']:
                    rec['A_body'] = tr.get('body', '')
                uidmap = m['uidmap']
                ref_cables = info['cables']
                fixed = set(info['fixed'])
                # F) persistência/continuidade deve ser checada com a bancada completa (antes de B/C/D)
                # Guardamos para depois de A/E; aqui A acabou de pontuar e salvar carreira.
                pg.wait_for_timeout(250)
                saved = pg.evaluate("""(id) => {
                  const c = JSON.parse(localStorage.getItem('onair-carreira-v1') || '{}');
                  const b = JSON.parse(localStorage.getItem('onair-bancada-' + id) || 'null');
                  return {stars: c.phases?.[id]?.bestStars || 0, plays: c.phases?.[id]?.plays || 0, xp: c.xp || 0,
                          devs: b?.state?.devices?.length || 0, cables: b?.state?.cables?.length || 0};
                }""", pid)
                rec['career_saved_after_A'] = {'stars': saved['stars'], 'plays': saved['plays'], 'xp': saved['xp'] > 0}
                # C) equipamento obrigatório ausente (remove um equipamento que atende requisito)
                req_uid = uidmap.get(info.get('required'))
                c_ok = False; c_removed = None
                candidates = [uidmap.get(info['required'])] if info.get('required') in uidmap else []
                candidates += [u for t, us in ((d['type'], []) for d in info['devices'] if d['type'] not in fixed) for u in us]
                candidates = [u for u in candidates if u]
                # fallback: qualquer device do jogador na UI
                if not candidates:
                    candidates = [u for u in pg.evaluate("() => [...document.querySelectorAll('#board .dev:not(.fixed)')].map(e=>e.dataset.uid)")]
                for cand in candidates[:4]:
                    if pg.locator(f'.dev[data-uid="{cand}"] .x').count() == 0:
                        continue
                    pg.evaluate("(u) => document.querySelector('.dev[data-uid=\"'+CSS.escape(u)+'\"] .x')?.click()", cand)
                    pg.wait_for_timeout(90)
                    trc = run_test(pg)
                    if trc['shown'] and trc['no']:
                        c_ok = True; c_removed = cand
                        break
                    # se ainda passou, desfaz e tenta outro
                    if pg.evaluate("() => { const t=document.getElementById('toast'); return !!t && t.classList.contains('show'); }"):
                        pg.evaluate("document.getElementById('tAct')?.click()"); pg.wait_for_timeout(80)
                    else:
                        # sem undo: interrompe tentativa
                        break
                rec['C_absent_fails'] = c_ok
                rec['C_removed'] = c_removed
                # E) recuperação do equipamento removido
                e1_ok = False
                if c_removed:
                    su = next((d['uid'] for d in info['devices'] if uidmap.get(d['uid']) == c_removed), None)
                    okr, how = undo_device(pg, c_removed, info, su, uidmap) if su else (False, '?')
                    trr = run_test(pg)
                    e1_ok = bool(okr and trr['shown'] and not trr['no'] and trr['stars'] > 0)
                    rec['E_device_recovery'] = {'method': how, 'pass': e1_ok}
                else:
                    rec['E_device_recovery'] = {'method': None, 'pass': False}
                # D) desconexão de cabo essencial (cabo de energia indo para equipamento do jogador)
                d_index = None
                for i, c in enumerate(ref_cables):
                    if c['type'] == 'ac' and uidmap.get(c['to']['uid']) and c['to']['uid']:
                        # prefere cabo ligado a equipamento do jogador (não fixo)
                        typ_to = next((d['type'] for d in info['devices'] if d['uid'] == c['to']['uid']), None)
                        if typ_to not in fixed:
                            d_index = i
                            break
                if d_index is None:
                    d_index = next((i for i, c in enumerate(ref_cables) if c['type'] == 'ac'), 0 if ref_cables else None)
                rec['D_cable_index'] = d_index
                d_ok = False
                if d_index is not None:
                    before_n = counts(pg)['wires']
                    remove_wire(pg, d_index)
                    pg.wait_for_timeout(90)
                    after_n = counts(pg)['wires']
                    trd = run_test(pg)
                    d_ok = bool(after_n < before_n and trd['shown'] and trd['no'])
                    rec['D_cable_removed'] = after_n < before_n
                    rec['D_fails'] = d_ok
                    # E) recuperação do cabo desconectado: compara o estado salvo com a referência
                    # e religa pelas portas o cabo que realmente sumiu (o clique pode pegar o traço mais próximo).
                    cur = pg.evaluate("(id) => JSON.parse(localStorage.getItem('onair-bancada-' + id) || 'null')?.state?.cables || []", pid)
                    have = set((c['from']['uid'], c['from']['port'], c['to']['uid'], c['to']['port']) for c in cur)
                    missing_cables = []
                    for rc in ref_cables:
                        key = (uidmap.get(rc['from']['uid']), rc['from']['port'], uidmap.get(rc['to']['uid']), rc['to']['port'])
                        if key not in have:
                            missing_cables.append(rc)
                    for rc in missing_cables:
                        connect(pg, uidmap[rc['from']['uid']], rc['from']['port'], uidmap[rc['to']['uid']], rc['to']['port'])
                    pg.wait_for_timeout(90)
                    rec['E_cable_missing_count'] = len(missing_cables)
                    trr2 = run_test(pg)
                    rec['E_cable_recovery'] = bool(trr2['shown'] and not trr2['no'] and trr2['stars'] > 0)
                else:
                    rec['D_cable_removed'] = False; rec['D_fails'] = False; rec['E_cable_recovery'] = False
                # F) persistência/continuidade: reload, bancada/carreira mantidas, teste passa
                pg.wait_for_timeout(300)
                before = counts(pg)
                pg.reload(); pg.wait_for_timeout(800)
                pg.evaluate("document.querySelectorAll('.modal.show').forEach(m=>m.classList.remove('show'))")
                after = counts(pg)
                saved2 = pg.evaluate("""(id) => {
                  const c = JSON.parse(localStorage.getItem('onair-carreira-v1') || '{}');
                  const b = JSON.parse(localStorage.getItem('onair-bancada-' + id) || 'null');
                  return {stars: c.phases?.[id]?.bestStars || 0, plays: c.phases?.[id]?.plays || 0, xp: c.xp || 0,
                          devs: b?.state?.devices?.length || 0, cables: b?.state?.cables?.length || 0,
                          phase: localStorage.getItem('onair-fase-atual')};
                }""", pid)
                trf = run_test(pg)
                rec['F_persistence'] = {'devs_kept': before['devs'] == after['devs'] and after['devs'] > 0,
                                        'wires_kept': before['wires'] == after['wires'] and after['wires'] > 0,
                                        'phase_kept': saved2['phase'] == pid,
                                        'career_kept': saved2['stars'] > 0 and saved2['plays'] > 0 and saved2['xp'] > 0,
                                        'pass': bool(trf['shown'] and not trf['no'] and trf['stars'] > 0)}
                # B) bancada incompleta: zera os equipamentos do jogador e testa
                pg.evaluate("document.getElementById('bReset')?.click()"); pg.wait_for_timeout(120)
                cc = counts(pg)
                rec['B_bench_devs_after_reset'] = cc['devs']
                trb = run_test(pg)
                rec['B_incomplete_fails'] = bool(trb['shown'] and trb['no'])
                rec['page_errors'] = errors[err0:]
                rec['seconds'] = round(time.time() - t0, 1)
            except Exception as ex:
                rec['error'] = f'{type(ex).__name__}: {ex}'
                rec['page_errors'] = errors[err0:]
                rec['seconds'] = round(time.time() - t0, 1)
                try:
                    pg.evaluate("document.querySelectorAll('.modal.show').forEach(m=>m.classList.remove('show'))")
                except Exception:
                    pass
            res['phases'][pid] = rec
            mark = 'OK ' if rec.get('A_pass') else 'FALHA'
            print(f"[{n:02d}/{len(ids)}] {mark} {pid} A={rec.get('A_pass')} B={rec.get('B_incomplete_fails')} C={rec.get('C_absent_fails')} D={rec.get('D_fails')} E={rec.get('E_device_recovery',{}).get('pass')}/{rec.get('E_cable_recovery')} F={rec.get('F_persistence',{}).get('pass')} ({rec.get('seconds')}s)", flush=True)
            with open(OUT, 'w', encoding='utf-8') as f:
                json.dump(res, f, ensure_ascii=False, indent=1)
        b.close()
    res['finished'] = time.strftime('%Y-%m-%dT%H:%M:%S')
    res['page_errors_total'] = errors[-20:]
    with open(OUT, 'w', encoding='utf-8') as f:
        json.dump(res, f, ensure_ascii=False, indent=1)
    # resumo
    okA = sum(1 for r in res['phases'].values() if r.get('A_pass'))
    print(f"\nResumo: {okA}/{len(ids)} fases com solucao correta aprovada", flush=True)
    return 0


if __name__ == '__main__':
    sys.exit(main())
