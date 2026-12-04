// Interface: catálogo, bancada (cards + cabos SVG), checklist, briefing e teste.
import { PORTS } from '../data/ports.js';
import { EQUIPMENT, CATALOG, CATEGORIES } from '../data/equipment.js';
import { BRIEFINGS, UPCOMING } from '../data/briefings.js';
import { REFERENCES } from '../data/solutions.js';
import { canConnect, evaluate, missing, liveCables, bill, stars, levelFor, applyResult } from '../engine/graph.js';
import { icon, starIcon } from './icons.js';

// Ícone ilustrado quando existe; senão, o ícone de traço.
const art = (e, size) => e.img
  ? `<img class="art" draggable="false" src="assets/icons/${e.img}.webp" width="${size}" height="${size}" alt="" loading="lazy" decoding="async">`
  : icon(e.icon, Math.round(size * 0.7));

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const money = (n) => (n < 0 ? '-\u00a0' : '') + '$\u00a0' + Math.abs(n).toLocaleString('pt-BR');
const SIM_URL = 'simulador-corte/index.html';
const CAREER_KEY = 'onair-carreira-v1';
const PHASE_KEY = 'onair-fase-atual';
const benchKey = (id) => `onair-bancada-${id}`;
const DEFAULT_VENUE = ['local-tomada', 'local-internet'];

// Migração: a bancada da v0.1 (chave única, antes das fases) vira a bancada da Fase 1.
try {
  const OLD_KEY = 'regie-montagem-v1', old = localStorage.getItem(OLD_KEY);
  if (old != null) {
    if (localStorage.getItem(benchKey('f1-forum')) == null) localStorage.setItem(benchKey('f1-forum'), old);
    localStorage.removeItem(OLD_KEY);
  }
} catch {}

const board = $('board'), stage = $('stage'), wiresSvg = $('wires'), tempSvg = $('temp');

/* ---------- carreira (nível, XP, dinheiro da produtora) ---------- */
const newCareer = () => ({ version: 1, xp: 0, money: 0, phases: {} });
let C = newCareer();
try { const raw = JSON.parse(localStorage.getItem(CAREER_KEY)); if (raw && typeof raw === 'object' && raw.phases) C = { ...newCareer(), ...raw }; } catch {}
const saveCareer = () => { try { localStorage.setItem(CAREER_KEY, JSON.stringify(C)); } catch {} };
const level = () => levelFor(C.xp).level;
const unlocked = (b) => level() >= (b.minLevel ?? 1);

/* ---------- fase atual e bancada da fase ---------- */
let F = BRIEFINGS[0], REF = null, chosen = false;
try {
  const id = localStorage.getItem(PHASE_KEY), b = BRIEFINGS.find((x) => x.id === id);
  if (b && unlocked(b)) { F = b; chosen = true; }
} catch {}
const refBill = (b) => REFERENCES[b.id] ? bill(CATALOG, REFERENCES[b.id]()) : null;
REF = refBill(F);

// Bancada nova: equipamentos fixos do local (briefing.venue) em grade a partir do canto superior esquerdo,
// para caberem na área visível da bancada mesmo com 4 fixos: 2 colunas quando a bancada visível comporta
// (24 + 230 + 210 + margem), senão 1 coluna (celular). A altura da linha considera o número de portas do card.
// Só define a posição inicial: bancadas salvas mantêm as posições gravadas.
const VENUE_COL = 230, VENUE_X = 24, CARD_W = 210;
const venueCols = () => {
  const w = stage.clientWidth || innerWidth;
  return w >= VENUE_X + VENUE_COL + CARD_W + 16 ? 2 : 1;
};
const fresh = () => {
  const venue = (F.venue || DEFAULT_VENUE).filter((t) => CATALOG[t]);
  const devices = [], cols = venueCols();
  let y = 24;
  for (let i = 0; i < venue.length; i += cols) {
    const row = venue.slice(i, i + cols);
    row.forEach((type, j) => devices.push({ uid: `${type}#${i + j + 1}`, type, x: VENUE_X + j * VENUE_COL, y }));
    y += 40 + Math.max(...row.map((t) => 60 + 30 * (CATALOG[t].ports?.length || 0)));
  }
  return { seq: venue.length, mistakes: 0, cables: [], devices };
};
let S = fresh(), seen = false;
function loadBench() {
  S = fresh(); seen = false;
  try { const raw = JSON.parse(localStorage.getItem(benchKey(F.id))); if (raw?.state?.devices) { S = raw.state; seen = !!raw.seen; } } catch {}
  if (!Number.isFinite(S.mistakes)) S.mistakes = 0;
}
loadBench();
const save = () => { try { localStorage.setItem(benchKey(F.id), JSON.stringify({ state: S, seen })); } catch {} };
function careerBtn() {
  const lv = levelFor(C.xp).level;
  $('bCareer').innerHTML = `Nv <b>${lv}</b><span class="cm"> · ${esc(money(C.money))}</span>`;
  $('bCareer').setAttribute('aria-label', `Carreira: nível ${lv}, ${money(C.money)} em caixa`);
}
const starRow = (n, size, cls = 'stars') => `<div class="${cls}" role="img" aria-label="${n} de 3 estrelas">${[1, 2, 3].map((i) => starIcon(i <= n, size)).join('')}</div>`;

/* ---------- catálogo ---------- */
function phaseHeader() {
  $('phase').textContent = F.title;
  $('phaseNo').textContent = `F${BRIEFINGS.indexOf(F) + 1}`;
  $('bFases').setAttribute('aria-label', `Fases (atual: ${F.title})`);
  $('bFases').title = 'Escolher fase';
}
$('bFases').querySelector('.ic').innerHTML = icon('phases', 22);
phaseHeader();
$('cat').innerHTML = CATEGORIES.map((c) => `<h3>${c}</h3>` + EQUIPMENT.filter((e) => e.cat === c).map((e) =>
  `<button class="item" data-add="${e.id}">${art(e, 56)}<b>${esc(e.name)} <em>${money(e.price)}</em></b><span>${esc(e.desc)}</span></button>`).join('')).join('');
$('cat').addEventListener('click', (e) => { const b = e.target.closest('[data-add]'); if (b) addDevice(b.dataset.add); });
$('legend').innerHTML = Object.entries(PORTS).map(([k, p]) => `<span style="--c:${p.color}"><i></i>${p.label}</span>`).join('');

function addDevice(type) {
  const vw = stage.clientWidth, vh = stage.clientHeight, x0 = stage.scrollLeft + 20, y0 = stage.scrollTop + 20;
  const boxes = [...board.querySelectorAll('.dev')].map((el) => [el.offsetLeft, el.offsetTop, el.offsetWidth, el.offsetHeight]);
  const h = 60 + Math.max(1, CATALOG[type].ports.length) * 18;
  let spot = null;
  for (let y = y0; y < y0 + Math.max(vh, 400) - 60 && !spot; y += 30)
    for (let x = x0; x < x0 + Math.max(vw, 260) - 200 && !spot; x += 30)
      if (!boxes.some(([bx, by, bw, bh]) => x < bx + bw + 16 && x + 226 > bx && y < by + bh + 16 && y + h > by)) spot = [x, y];
  const [x, y] = spot || [x0 + (S.seq % 6) * 24, y0 + (S.seq % 6) * 24];
  S.devices.push({ uid: `${type}#${++S.seq}`, type, x: Math.min(x, 1980), y: Math.min(y, 1400) });
  clearTest(); render();
  toast(`${CATALOG[type].name} na bancada.`);
}
function removeDevice(uid) {
  const d = S.devices.find((d) => d.uid === uid), cab = S.cables.filter((c) => c.from.uid === uid || c.to.uid === uid);
  S.devices = S.devices.filter((x) => x !== d); S.cables = S.cables.filter((c) => !cab.includes(c));
  clearTest(); render();
  toast(`${CATALOG[d.type].name} removido.`, 'Desfazer', () => { S.devices.push(d); S.cables.push(...cab); render(); });
}

/* ---------- render ---------- */
let lastEval = null;
function portHtml(d, p, conn) {
  const t = PORTS[p.type];
  return `<div class="port ${p.dir}${conn.has(p.id) ? ' on' : ''}" tabindex="0" data-uid="${esc(d.uid)}" data-port="${p.id}" data-type="${p.type}" data-dir="${p.dir}" style="--c:${t.color}" title="${esc(t.cable + ': ' + t.desc)}"><i></i><span>${esc(p.label)}${p.req ? '' : ''}</span></div>`;
}
function render() {
  const ev = evaluate(CATALOG, S, F); lastEval = ev;
  board.querySelectorAll('.dev').forEach((el) => el.remove());
  const frag = document.createDocumentFragment();
  for (const d of S.devices) {
    const e = CATALOG[d.type], conn = new Set(S.cables.flatMap((c) => [c.from.uid === d.uid ? c.from.port : null, c.to.uid === d.uid ? c.to.port : null]));
    const miss = ev.active.get(d.uid) ? [] : missing(CATALOG, S, d.uid, ev.active);
    const el = document.createElement('div');
    el.className = `dev${e.fixed ? ' fixed' : ''}${miss.length ? ' off' : ''}`;
    el.dataset.uid = d.uid; el.style.left = d.x + 'px'; el.style.top = d.y + 'px';
    const ins = e.ports.filter((p) => p.dir === 'in').map((p) => portHtml(d, p, conn)).join('');
    const outs = e.ports.filter((p) => p.dir === 'out').map((p) => portHtml(d, p, conn)).join('');
    el.innerHTML = `<div class="hd">${art(e, 34)}<b>${esc(e.name)}</b>${e.fixed ? '' : '<button class="x" aria-label="Remover">×</button>'}</div>`
      + (miss.length ? `<div class="warn">${esc(miss.join(' · '))}</div>` : '')
      + (e.ports.length ? `<div class="ports"><div class="col">${ins}</div><div class="col">${outs}</div></div>` : `<div class="note">${esc(e.desc)}</div>`);
    frag.append(el);
  }
  board.append(frag);
  drawWires(); panel(ev); save();
}
function dotPos(uid, port) {
  const el = board.querySelector(`.port[data-uid="${CSS.escape(uid)}"][data-port="${port}"] i`);
  if (!el) return null;
  const r = el.getBoundingClientRect(), b = board.getBoundingClientRect();
  return [r.left - b.left + r.width / 2, r.top - b.top + r.height / 2];
}
const curve = ([x1, y1], [x2, y2]) => { const dx = Math.max(50, Math.abs(x2 - x1) / 2); return `M${x1} ${y1}C${x1 + dx} ${y1},${x2 - dx} ${y2},${x2} ${y2}`; };
let flowing = new Set();
function drawWires() {
  wiresSvg.innerHTML = S.cables.map((c) => {
    const a = dotPos(c.from.uid, c.from.port), b = dotPos(c.to.uid, c.to.port);
    if (!a || !b) return '';
    const col = PORTS[c.type].color;
    return `<path d="${curve(a, b)}" stroke="${col}" style="color:${col}" class="${c.type === 'rf' ? 'rf' : ''}${flowing.has(c.id) ? ' flow' : ''}" data-cable="${esc(c.id)}"><title>${esc(PORTS[c.type].cable)} · toque para tirar</title></path>`;
  }).join('');
}
function panel(ev) {
  const done = ev.reqs.filter((r) => r.ok).length, total = ev.reqs.length;
  $('reqCount').textContent = `${done}/${total}`;
  $('reqBar').firstElementChild.style.width = (total ? (done / total) * 100 : 0) + '%';
  $('reqBar').setAttribute('aria-valuemax', total); $('reqBar').setAttribute('aria-valuenow', done);
  $('reqs').innerHTML = ev.reqs.map((r) => `<li class="${r.ok ? 'ok' : ''}"><span class="s"></span><span>${esc(r.label)}</span><span class="d">${esc(r.detail || '')}</span></li>`).join('');
  const b = bill(CATALOG, S);
  const over = F.budget != null && b.total > F.budget;
  $('tot').innerHTML = esc(money(b.total)) + (F.budget != null ? ` <small>de ${esc(money(F.budget))}</small>` : '');
  $('tot').classList.toggle('over', over);
  const cb = $('costBar');
  cb.hidden = F.budget == null;
  if (F.budget != null) {
    cb.firstElementChild.style.width = Math.min(100, (b.total / F.budget) * 100) + '%';
    cb.classList.toggle('over', over);
    cb.setAttribute('aria-valuemax', F.budget); cb.setAttribute('aria-valuenow', Math.min(b.total, F.budget));
    const pr = F.budget - b.total;
    $('profit').textContent = !b.items ? 'Monte o setup para ver o lucro previsto' : pr >= 0 ? `Lucro previsto: ${money(pr)}` : `Prejuízo: ${money(-pr)} (estourou a verba)`;
    $('profit').classList.toggle('neg', pr < 0);
  } else $('profit').textContent = '';
  $('mist').textContent = `Erros de conexão: ${S.mistakes || 0}`;
  $('totNote').textContent = `${b.items} itens · equipamentos ${money(b.gear)} · cabos ${money(b.cableCost)}`;
  const rows = Object.entries(b.cables);
  $('cables').innerHTML = rows.length ? rows.map(([t, n]) => `<li><span>${esc(PORTS[t].cable)}</span><b>${n}×</b></li>`).join('') : '<li><span style="color:var(--mute)">Nenhum cabo ainda</span></li>';
  railSummary(done, total, b.total, over);
}
// Resumo do checklist recolhido: trilho vertical (desktop) e texto no botão (celular).
function railSummary(done, total, cost, over) {
  const num = (n) => Math.abs(n).toLocaleString('pt-BR');
  const pct = total ? (done / total) * 100 : 0, hasBudget = F.budget != null;
  $('railSide').innerHTML = `<div class="rs${total && done === total ? ' done' : ''}"><b>${esc(`${done}/${total}`)}</b><small>itens</small></div>`
    + `<span class="vbar"><i style="height:${pct}%"></i></span>`
    + `<div class="rs${over ? ' over' : ''}"><small>$</small><b>${esc(num(cost))}</b>${hasBudget ? `<small>de ${esc(num(F.budget))}</small>` : ''}</div>`
    + (hasBudget ? `<span class="vbar${over ? ' over' : ''}"><i style="height:${Math.min(100, (cost / F.budget) * 100)}%"></i></span>` : '')
    + '<span class="vt">Checklist</span>';
  $('tSideSum').innerHTML = `${esc(`${done}/${total}`)} · <span class="${over ? 'over' : ''}">${esc(money(cost))}</span>`;
  sideSum = `${done} de ${total} itens, custo ${money(cost)}${hasBudget ? ` de ${money(F.budget)}` : ''}${over ? ', verba estourada' : ''}`;
  labelPane('side');
}

/* ---------- painéis recolhíveis (catálogo e checklist) ---------- */
const LAYOUT_KEY = 'onair-layout-v1';
let L = { cat: true, side: true }, sideSum = '';
try { const raw = JSON.parse(localStorage.getItem(LAYOUT_KEY)); if (raw && typeof raw === 'object') L = { cat: raw.cat !== false, side: raw.side !== false }; } catch {}
const PANES = {
  cat: { btn: $('tCat'), body: $('cat'), rail: $('railCat'), name: 'catálogo', key: '[' },
  side: { btn: $('tSide'), body: $('sideBody'), rail: $('railSide'), name: 'checklist', key: ']' }
};
function labelPane(k) {
  const p = PANES[k], open = L[k], label = `${open ? 'Ocultar' : 'Mostrar'} ${p.name}`;
  p.btn.setAttribute('aria-expanded', String(open));
  p.btn.setAttribute('aria-label', label + (!open && k === 'side' && sideSum ? ` (${sideSum})` : ''));
  p.btn.title = `${label} (atalho ${p.key})`;
  p.btn.querySelector('.lbl').textContent = label;
  p.btn.querySelector('.ic').innerHTML = icon(open ? 'panelClose' : 'panelOpen', 22);
}
function syncPane(k) {
  document.documentElement.classList.toggle(`${k}-off`, !L[k]);
  PANES[k].body.inert = !L[k];
  labelPane(k);
}
function togglePane(k) {
  const p = PANES[k];
  L[k] = !L[k];
  if (!L[k] && p.body.contains(document.activeElement)) p.btn.focus();
  syncPane(k);
  try { localStorage.setItem(LAYOUT_KEY, JSON.stringify(L)); } catch {}
  redrawSoon();
}
// Cabos dependem da posição das portas: redesenha quando a bancada muda de tamanho.
let rafWires = 0;
const redrawSoon = () => { if (!rafWires) rafWires = requestAnimationFrame(() => { rafWires = 0; drawWires(); }); };
for (const k of Object.keys(PANES)) {
  PANES[k].btn.addEventListener('click', () => togglePane(k));
  PANES[k].rail.addEventListener('click', () => { if (!L[k]) togglePane(k); });
  syncPane(k);
}
document.querySelector('.wrap').addEventListener('transitionend', (e) => { if (e.propertyName === 'grid-template-columns') drawWires(); });
if ('ResizeObserver' in window) new ResizeObserver(redrawSoon).observe(stage);
addEventListener('keydown', (e) => {
  if ((e.key !== '[' && e.key !== ']') || e.ctrlKey || e.metaKey || e.altKey) return;
  const t = e.target;
  if (t?.closest?.('input,select,textarea') || t?.isContentEditable || document.querySelector('.modal.show')) return;
  e.preventDefault(); togglePane(e.key === '[' ? 'cat' : 'side');
});

/* ---------- interações: arrastar card, ligar cabos ---------- */
let drag = null, wire = null, pending = null;
const portRef = (el) => ({ uid: el.dataset.uid, port: el.dataset.port, type: el.dataset.type, dir: el.dataset.dir });
const used = (ref) => S.cables.some((c) => (c.from.uid === ref.uid && c.from.port === ref.port) || (c.to.uid === ref.uid && c.to.port === ref.port));
function markCompat(ref) {
  board.querySelectorAll('.port').forEach((p) => {
    const r = portRef(p);
    p.classList.toggle('compat', !!ref && r.uid !== ref.uid && r.type === ref.type && r.dir !== ref.dir && !used(r));
    p.classList.toggle('sel', !!ref && r.uid === ref.uid && r.port === ref.port);
  });
}
function tryConnect(a, b) {
  hidePendingToast();
  const r = canConnect(CATALOG, S, a, b);
  if (!r.ok) {
    // Só conta como erro o encaixe errado de lógica (tipo ou direção). Porta ocupada ou clique no mesmo equipamento é só aviso.
    if (r.reason === 'type' || r.reason === 'dir') { S.mistakes = (S.mistakes || 0) + 1; save(); $('mist').textContent = `Erros de conexão: ${S.mistakes}`; }
    toast(r.msg, null, null, true); return;
  }
  S.cables.push(r.cable); clearTest(); render();
}
board.addEventListener('pointerdown', (e) => {
  const x = e.target.closest('.x');
  if (x) return;
  const port = e.target.closest('.port');
  if (port) {
    e.preventDefault();
    const ref = portRef(port);
    if (pending && !(pending.uid === ref.uid && pending.port === ref.port)) { const p = pending; pending = null; markCompat(null); tryConnect(p, ref); return; }
    const start = dotPos(ref.uid, ref.port);
    wire = { ref, start, sx: e.clientX, sy: e.clientY, moved: false };
    markCompat(ref);
    return;
  }
  const hd = e.target.closest('.hd');
  if (hd) {
    e.preventDefault();
    const el = hd.parentElement, d = S.devices.find((d) => d.uid === el.dataset.uid);
    drag = { el, d, ox: e.clientX - d.x, oy: e.clientY - d.y };
    el.style.zIndex = 3; hd.style.cursor = 'grabbing';
    return;
  }
  if (pending && !e.target.closest('path')) { pending = null; markCompat(null); hidePendingToast(); }
});
addEventListener('pointermove', (e) => {
  if (drag) {
    drag.d.x = Math.max(0, Math.min(2000, e.clientX - drag.ox)); drag.d.y = Math.max(0, Math.min(1420, e.clientY - drag.oy));
    drag.el.style.left = drag.d.x + 'px'; drag.el.style.top = drag.d.y + 'px'; drawWires();
  } else if (wire) {
    if (Math.hypot(e.clientX - wire.sx, e.clientY - wire.sy) > 6) wire.moved = true;
    const b = board.getBoundingClientRect(), end = [e.clientX - b.left, e.clientY - b.top];
    const [a, z] = wire.ref.dir === 'out' ? [wire.start, end] : [end, wire.start];
    tempSvg.innerHTML = `<path d="${curve(a, z)}" fill="none" stroke="${PORTS[wire.ref.type].color}" stroke-width="4" stroke-dasharray="8 6" stroke-linecap="round"/>`;
  }
});
function endDrag() { if (!drag) return; drag.el.style.zIndex = ''; drag.el.querySelector('.hd').style.cursor = ''; drag = null; save(); }
// O navegador cancelou o ponteiro (drag nativo, gesto do sistema, janela perdeu o foco): encerra arrasto e cabo sem ligar nada.
function cancelPointer() {
  endDrag();
  if (wire) { wire = null; tempSvg.innerHTML = ''; if (!pending) markCompat(null); }
}
addEventListener('pointercancel', cancelPointer);
addEventListener('blur', cancelPointer);
addEventListener('dragstart', (e) => { if (e.target.closest?.('#board')) e.preventDefault(); });
addEventListener('pointerup', (e) => {
  if (drag) { endDrag(); return; }
  if (!wire) return;
  const w = wire; wire = null; tempSvg.innerHTML = '';
  const target = document.elementFromPoint(e.clientX, e.clientY)?.closest('.port');
  if (target && !(target.dataset.uid === w.ref.uid && target.dataset.port === w.ref.port)) { markCompat(null); tryConnect(w.ref, portRef(target)); }
  else if (!w.moved) { pending = w.ref; markCompat(w.ref); toast(`${PORTS[w.ref.type].label} selecionada. Toque na porta de destino.`); tPending = true; }
  else markCompat(null);
});
board.addEventListener('click', (e) => {
  const x = e.target.closest('.x');
  if (x) { removeDevice(x.closest('.dev').dataset.uid); return; }
  const p = e.target.closest('path[data-cable]');
  if (p) {
    const c = S.cables.find((c) => c.id === p.dataset.cable);
    S.cables = S.cables.filter((k) => k !== c); clearTest(); render();
    toast(`${PORTS[c.type].cable} removido.`, 'Desfazer', () => { S.cables.push(c); render(); });
  }
});
board.addEventListener('keydown', (e) => {
  const port = e.target.closest('.port');
  if (port && (e.key === 'Enter' || e.key === ' ')) {
    e.preventDefault(); const ref = portRef(port);
    if (pending) { const p = pending; pending = null; markCompat(null); hidePendingToast(); if (!(p.uid === ref.uid && p.port === ref.port)) tryConnect(p, ref); }
    else { pending = ref; markCompat(ref); }
  }
  if (e.key === 'Escape') { pending = null; markCompat(null); hidePendingToast(); }
});

/* ---------- toast ---------- */
let tTimer = 0, tPending = false;
// Fecha o aviso "porta selecionada" quando a seleção termina (ligou, cancelou ou trocou de aviso).
function hidePendingToast() { if (tPending) { clearTimeout(tTimer); $('toast').classList.remove('show'); tPending = false; } }
function toast(msg, action, fn, isErr) {
  tPending = false;
  $('tMsg').textContent = msg; $('toast').classList.toggle('err', !!isErr);
  const b = $('tAct'); b.style.display = action ? '' : 'none'; b.textContent = action || '';
  b.onclick = () => { fn && fn(); $('toast').classList.remove('show'); };
  $('toast').classList.add('show'); clearTimeout(tTimer);
  tTimer = setTimeout(() => $('toast').classList.remove('show'), action ? 5000 : 3200);
}

/* ---------- briefing ---------- */
function openBrief() {
  $('briefBody').innerHTML = `<p class="cl">${esc(F.client)}</p><h2 id="bT">${esc(F.title)}</h2>
  ${F.budget != null ? `<div class="verba"><b>Verba disponível: ${esc(money(F.budget))}</b><span>O que sobrar é o lucro da sua produtora</span></div>` : ''}
  <p>${esc(F.summary)}</p>
  <ul class="run">${F.rundown.map(([t, a, b]) => `<li><time>${t}</time><div><b>${esc(a)}</b><span>${esc(b)}</span></div></li>`).join('')}</ul>
  <ul class="notes">${F.notes.map((n) => `<li>${esc(n)}</li>`).join('')}</ul>
  <div class="acts"><button class="btn go" id="bStart">${seen ? 'Voltar para a bancada' : 'Começar a montagem'}</button></div>`;
  $('brief').classList.add('show'); $('brief').scrollTop = 0; $('bStart').focus({ preventScroll: true });
  $('bStart').onclick = () => { seen = true; save(); $('brief').classList.remove('show'); };
}
$('bBrief').onclick = openBrief;
$('bReset').onclick = () => {
  const old = S; S = fresh(); clearTest(); render();
  toast('Bancada zerada.', 'Desfazer', () => { S = old; render(); });
};

/* ---------- teste de transmissão ---------- */
function clearTest() { if (flowing.size) { flowing = new Set(); } board.querySelectorAll('.dev.air').forEach((el) => el.classList.remove('air')); }
$('bTest').onclick = () => {
  const ev = evaluate(CATALOG, S, F);
  flowing = new Set(liveCables(S, ev.air).map((c) => c.id));
  render();
  board.querySelectorAll('.dev').forEach((el) => el.classList.toggle('air', ev.air.has(el.dataset.uid)));
  const net = S.devices.find((d) => d.type === 'local-internet');
  if (net) stage.scrollTo({ left: Math.max(0, net.x - stage.clientWidth + 260), top: Math.max(0, net.y - 40), behavior: 'smooth' });
  setTimeout(() => showResult(ev), 1400);
};
function showResult(ev) {
  const b = bill(CATALOG, S);
  const st = stars(CATALOG, S, F, { refCost: REF?.total, mistakes: S.mistakes || 0 });
  if (st.stars > 0) {
    const before = levelFor(C.xp).level;
    const { career, gained } = applyResult(C, F.id, { stars: st.stars, onAir: st.onAir, profit: st.profit });
    C = career; saveCareer(); careerBtn();
    const after = levelFor(C.xp).level;
    const factor = F.stars?.efficiency ?? 1.05;
    const effWhy = [];
    if (REF && b.total > REF.total * factor) effWhy.push(`Setup ${money(b.total - REF.total)} acima da referência`);
    const freed = BRIEFINGS.filter((x) => (x.minLevel ?? 1) > before && (x.minLevel ?? 1) <= after);
    if (S.mistakes > 0) effWhy.push(`${S.mistakes} ${S.mistakes > 1 ? 'erros' : 'erro'} de conexão`);
    const rows = [
      [true, 'No ar', 'O sinal de todas as fontes chegou na internet.'],
      [st.withinBudget, 'Dentro da verba', st.withinBudget ? (st.budget != null ? `Sobrou ${money(st.profit)} de lucro.` : 'Sem verba definida.') : `Estourou a verba em ${money(st.cost - st.budget)}`],
      [st.stars === 3, 'Setup enxuto e sem erros', st.stars === 3 ? 'Custo perto da referência e nenhum cabo recusado.'
        : !st.withinBudget ? 'Primeiro feche dentro da verba.'
        : effWhy.join(' · ') + (S.mistakes > 0 ? '. Monte de novo sem encaixes errados para a 3ª estrela.' : '')]
    ];
    const parts = [gained.xp > 0 ? `+${gained.xp} XP` : '', gained.money > 0 ? `+${money(gained.money)}` : ''].filter(Boolean);
    $('resBody').innerHTML = `<p class="cl">Teste de transmissão</p><h2 id="rT" class="big">No ar!</h2>
    ${starRow(st.stars, 56)}
    <ul class="why">${rows.map(([ok, t, d]) => `<li class="${ok ? 'ok' : ''}">${ok ? icon('check', 22) : starIcon(false, 22)}<div><b>${esc(t)}</b><span>${esc(d)}</span></div></li>`).join('')}</ul>
    ${after > before ? `<div class="lvlup">Subiu para o nível ${after}!</div>` : ''}
    ${freed.length ? `<p><b>Fase liberada:</b> ${esc(freed.map((x) => x.title).join(', '))}</p>` : ''}
    ${parts.length ? `<div class="gain">${esc(parts.join(' · '))}</div>` : '<p class="gain none">Nada novo: faça melhor que seu recorde para ganhar mais.</p>'}
    <div class="cmp"><div><span>Seu setup</span><b>${money(b.total)}</b><span>${b.items} itens</span></div>${REF ? `<div><span>Setup de referência</span><b>${money(REF.total)}</b><span>${REF.items} itens</span></div>` : ''}</div>
    <div class="acts"><button class="btn" id="rClose">Continuar ajustando</button>${freed.length
      ? '<button class="btn" id="rFases">Ver fases</button>' : '<button class="btn" id="rCareer">Ver carreira</button>'}<a class="btn go" href="${SIM_URL}" target="_blank" rel="noopener">Ir ao ar e cortar</a></div>`;
    if ($('rCareer')) $('rCareer').onclick = () => { $('result').classList.remove('show'); openCareer(); };
    if ($('rFases')) $('rFases').onclick = () => { $('result').classList.remove('show'); openFases(); };
  } else {
    const fails = ev.reqs.filter((r) => !r.ok);
    $('resBody').innerHTML = `<p class="cl">Teste de transmissão</p><h2 id="rT" class="big no">Ainda não dá para ir ao ar</h2>
    <p>${fails.length} ${fails.length > 1 ? 'itens do checklist ainda falham' : 'item do checklist ainda falha'}. Os cabos com sinal chegando na internet estão piscando na bancada.</p>
    <ul class="fails">${fails.map((r) => `<li><b>${esc(r.label)}</b>${r.detail ? ` (${esc(r.detail)})` : ''}<span>${esc(r.hint)}</span></li>`).join('')}</ul>
    <div class="acts"><button class="btn go" id="rClose">Voltar para a bancada</button></div>`;
  }
  $('result').classList.add('show'); $('rClose').focus();
  $('rClose').onclick = () => $('result').classList.remove('show');
}

/* ---------- carreira: partes comuns (modal e tela de fases) ---------- */
function careerTop(hid, kicker) {
  const { level, xpInLevel, xpForNext } = levelFor(C.xp);
  return `<div class="cr-top"><h2 id="${hid}">${kicker}Nível ${level}</h2><div class="cash"><span>Caixa da produtora</span><b>${esc(money(C.money))}</b></div>
      <div class="bar" role="progressbar" aria-label="XP no nível" aria-valuemin="0" aria-valuemax="${xpForNext}" aria-valuenow="${xpInLevel}"><i style="width:${(xpInLevel / xpForNext) * 100}%"></i></div>
      <div class="xp">${xpInLevel} / ${xpForNext} XP para o nível ${level + 1}</div></div>`;
}
const plays = (p) => `${p.plays} ${p.plays === 1 ? 'partida' : 'partidas'}`;
// Rodapé com "Recomeçar carreira" e confirmação na própria tela. `back` = botão de voltar (ou vazio).
let confirmWipe = false;
function wipeFoot(back) {
  return `<div class="cr-foot">${confirmWipe
    ? `<p>Apagar nível, XP, dinheiro e recordes? As montagens nas bancadas continuam.</p><div class="acts" style="margin:0"><button class="btn" id="wNo">Cancelar</button><button class="btn danger solid" id="wYes">Apagar carreira</button></div>`
    : `<div class="acts" style="margin:0">${back}<button class="btn danger" id="wWipe">Recomeçar carreira</button></div>`}</div>`;
}
function bindWipe(reopen) {
  if (confirmWipe) {
    $('wNo').onclick = () => { confirmWipe = false; reopen(); $('wWipe').focus(); };
    $('wYes').onclick = () => {
      confirmWipe = false; C = newCareer(); saveCareer(); careerBtn();
      // A fase atual pode ter trancado de novo: volta para a primeira liberada, sem abrir briefing.
      if (!unlocked(F)) loadPhase(BRIEFINGS.find(unlocked).id, { brief: false });
      reopen(); toast('Carreira zerada. As bancadas continuam como estavam.');
    };
    $('wNo').focus();
  } else $('wWipe').onclick = () => { confirmWipe = true; reopen(); };
}

/* ---------- carreira (modal) ---------- */
function openCareer() {
  const lv = level();
  const cards = BRIEFINGS.map((b) => {
    const p = C.phases?.[b.id], open = unlocked(b);
    return open
      ? `<li><b>${esc(b.title)}</b>${starRow(p?.bestStars || 0, 20, 'mini')}
      <span>${p ? `Melhor lucro ${esc(money(p.bestProfit))} · ${plays(p)}` : 'Ainda não testada. Monte e teste a transmissão.'}</span></li>`
      : `<li class="locked"><b>${esc(b.title)}</b><span class="tag">${icon('lock', 18)}Nível ${esc(b.minLevel)}</span><span>Libera no nível ${esc(b.minLevel)}</span></li>`;
  }).join('') + UPCOMING.map((u) => {
      const open = lv >= u.minLevel;
      return `<li class="${open ? '' : 'locked'}"><b>${esc(u.title)}</b>${open
        ? '<span class="tag soon">Em breve</span>'
        : `<span class="tag">${icon('lock', 18)}Nível ${esc(u.minLevel)}</span>`}
        <span>${open ? 'Você já tem nível. A fase chega numa próxima versão.' : `Libera no nível ${esc(u.minLevel)}`}</span></li>`;
    }).join('');
  $('careerBody').innerHTML = `<p class="cl">Carreira da produtora</p>${careerTop('cT', '')}
    <ul class="phases">${cards}</ul>
    ${wipeFoot('<button class="btn go" id="cClose">Voltar para a bancada</button><button class="btn" id="cFases">Fases</button>')}`;
  $('career').classList.add('show');
  bindWipe(openCareer);
  if (!confirmWipe) {
    $('cClose').onclick = closeCareer;
    $('cFases').onclick = () => { confirmWipe = false; $('career').classList.remove('show'); openFases(); };
    if (!document.activeElement || !$('career').contains(document.activeElement)) $('cClose').focus();
  }
}
function closeCareer() { confirmWipe = false; $('career').classList.remove('show'); $('bCareer').focus(); }
$('bCareer').onclick = openCareer;
$('career').addEventListener('click', (e) => { if (e.target === $('career')) closeCareer(); });
careerBtn();

/* ---------- tela de fases ---------- */
function phaseCard(b) {
  const p = C.phases?.[b.id], open = unlocked(b), cur = chosen && b.id === F.id;
  const [k, name] = b.title.includes(' · ') ? b.title.split(' · ') : ['', b.title];
  return `<li class="fcard${open ? '' : ' locked'}${cur ? ' cur' : ''}">
    <div class="k"><span>${esc(k)}</span>${cur ? '<em>Na bancada</em>' : ''}</div>
    <h3>${esc(name)}</h3><span class="who">${esc(b.client)}</span>
    ${b.budget != null ? `<span class="vb">Verba ${esc(money(b.budget))}</span>` : ''}
    <div class="meta">${starRow(p?.bestStars || 0, 20, 'mini')}<span>${p ? esc(plays(p)) : 'Nunca jogada'}</span></div>
    ${open ? `<button class="btn go" data-play="${esc(b.id)}" aria-label="Jogar ${esc(b.title)}">${cur ? 'Continuar' : 'Jogar'}</button>`
      : `<div class="lk">${icon('lock', 20)}Libera no nível ${esc(b.minLevel)}</div>`}</li>`;
}
function soonCard(u) {
  const open = level() >= u.minLevel;
  const [k, name] = u.title.includes(' · ') ? u.title.split(' · ') : ['', u.title];
  return `<li class="fcard locked${open ? ' soon' : ''}"><div class="k"><span>${esc(k)}</span></div><h3>${esc(name)}</h3>
    <span class="who">${open ? 'Você já tem nível. A fase chega numa próxima versão.' : 'Próxima fase da carreira.'}</span>
    <div class="lk">${icon('lock', 20)}${open ? 'Em breve' : `Libera no nível ${esc(u.minLevel)}`}</div></li>`;
}
function openFases() {
  ['brief', 'result', 'career'].forEach((m) => $(m).classList.remove('show'));
  $('fasesBody').innerHTML = `<p class="cl">Carreira da produtora</p>${careerTop('fT', '')}
    <h2 style="font-size:28px;margin:0 0 10px">Escolha a fase</h2>
    <ul class="fgrid">${BRIEFINGS.map(phaseCard).join('')}${UPCOMING.map(soonCard).join('')}</ul>
    <div class="fsim"><div><b>Simulador de corte</b><span>Treine o corte com o diretor dando os comandos.</span></div><a class="btn" href="${SIM_URL}" target="_blank" rel="noopener">Abrir simulador</a></div>
    ${wipeFoot(chosen ? '<button class="btn" id="fClose">Voltar para a bancada</button>' : '')}`;
  const wasOpen = $('fases').classList.contains('show');
  $('fases').classList.add('show');
  bindWipe(openFases);
  if ($('fClose')) $('fClose').onclick = closeFases;
  if (!wasOpen) { $('fases').scrollTop = 0; $('fasesBody').querySelector('.fcard.cur [data-play], [data-play]')?.focus({ preventScroll: true }); }
}
function closeFases() { if (!chosen) return; confirmWipe = false; $('fases').classList.remove('show'); $('bFases').focus(); }
$('fasesBody').addEventListener('click', (e) => {
  const b = e.target.closest('[data-play]');
  if (!b) return;
  confirmWipe = false; $('fases').classList.remove('show');
  if (chosen && b.dataset.play === F.id) { $('bFases').focus(); return; }
  loadPhase(b.dataset.play);
});
$('fases').addEventListener('click', (e) => { if (e.target === $('fases')) closeFases(); });
$('bFases').onclick = openFases;

// Troca de fase: salva a bancada atual e carrega a da fase escolhida (briefing, verba, checklist, referência).
function loadPhase(id, { brief = true } = {}) {
  const b = BRIEFINGS.find((x) => x.id === id);
  if (!b || !unlocked(b)) return;
  if (chosen) save();
  F = b; REF = refBill(F); chosen = true;
  try { localStorage.setItem(PHASE_KEY, F.id); } catch {}
  pending = null; drag = null; wire = null; tempSvg.innerHTML = '';
  $('toast').classList.remove('show');
  loadBench(); flowing = new Set();
  phaseHeader(); render(); stage.scrollTo(0, 0);
  if (brief && !seen) openBrief();
  else if (brief) toast(`${F.title} na bancada.`);
}

addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if ($('fases').classList.contains('show')) { closeFases(); return; }
  if ($('career').classList.contains('show')) closeCareer();
  $('result').classList.remove('show'); if (seen) $('brief').classList.remove('show');
});
addEventListener('resize', drawWires);

render();
if (!chosen) openFases();
else if (!seen) openBrief();
document.fonts?.ready.then(drawWires);
