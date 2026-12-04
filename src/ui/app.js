// Interface: catálogo, bancada (cards + cabos SVG), checklist, briefing e teste.
import { PORTS } from '../data/ports.js';
import { EQUIPMENT, CATALOG, CATEGORIES } from '../data/equipment.js';
import { BRIEFINGS } from '../data/briefings.js';
import { referenceF1 } from '../data/solutions.js';
import { canConnect, evaluate, missing, liveCables, bill } from '../engine/graph.js';
import { icon } from './icons.js';

// Ícone ilustrado quando existe; senão, o ícone de traço.
const art = (e, size) => e.img
  ? `<img class="art" src="assets/icons/${e.img}.webp" width="${size}" height="${size}" alt="" loading="lazy" decoding="async">`
  : icon(e.icon, Math.round(size * 0.7));

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const brl = (n) => 'R$ ' + n.toLocaleString('pt-BR');
const SIM_URL = 'simulador-corte/index.html';
const KEY = 'regie-montagem-v1';

const F = BRIEFINGS[0];
const REF = bill(CATALOG, referenceF1());
const board = $('board'), stage = $('stage'), wiresSvg = $('wires'), tempSvg = $('temp');

/* ---------- estado ---------- */
const fresh = () => ({ seq: 2, devices: [
  { uid: 'local-tomada#1', type: 'local-tomada', x: 40, y: 40 },
  { uid: 'local-internet#2', type: 'local-internet', x: 1100, y: 40 }
], cables: [] });
let S = fresh(), seen = false;
try { const raw = JSON.parse(localStorage.getItem(KEY)); if (raw?.state?.devices) { S = raw.state; seen = !!raw.seen; } } catch {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ state: S, seen })); } catch {} };

/* ---------- catálogo ---------- */
$('phase').textContent = F.title;
$('cat').innerHTML = CATEGORIES.map((c) => `<h3>${c}</h3>` + EQUIPMENT.filter((e) => e.cat === c).map((e) =>
  `<button class="item" data-add="${e.id}">${art(e, 56)}<b>${esc(e.name)} <em>${brl(e.price)}</em></b><span>${esc(e.desc)}</span></button>`).join('')).join('');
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
  $('reqs').innerHTML = ev.reqs.map((r) => `<li class="${r.ok ? 'ok' : ''}"><span class="s"></span><span>${esc(r.label)}</span><span class="d">${esc(r.detail || '')}</span></li>`).join('');
  const b = bill(CATALOG, S);
  $('tot').textContent = brl(b.total);
  $('totNote').textContent = `${b.items} itens · equipamentos ${brl(b.gear)} · cabos ${brl(b.cableCost)}`;
  const rows = Object.entries(b.cables);
  $('cables').innerHTML = rows.length ? rows.map(([t, n]) => `<li><span>${esc(PORTS[t].cable)}</span><b>${n}×</b></li>`).join('') : '<li><span style="color:var(--mute)">Nenhum cabo ainda</span></li>';
}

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
  const r = canConnect(CATALOG, S, a, b);
  if (!r.ok) { toast(r.msg, null, null, true); return; }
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
    const el = hd.parentElement, d = S.devices.find((d) => d.uid === el.dataset.uid);
    drag = { el, d, ox: e.clientX - d.x, oy: e.clientY - d.y };
    el.style.zIndex = 3; hd.style.cursor = 'grabbing';
    return;
  }
  if (pending && !e.target.closest('path')) { pending = null; markCompat(null); }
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
addEventListener('pointerup', (e) => {
  if (drag) { drag.el.style.zIndex = ''; drag.el.querySelector('.hd').style.cursor = ''; drag = null; save(); return; }
  if (!wire) return;
  const w = wire; wire = null; tempSvg.innerHTML = '';
  const target = document.elementFromPoint(e.clientX, e.clientY)?.closest('.port');
  if (target && !(target.dataset.uid === w.ref.uid && target.dataset.port === w.ref.port)) { markCompat(null); tryConnect(w.ref, portRef(target)); }
  else if (!w.moved) { pending = w.ref; markCompat(w.ref); toast(`${PORTS[w.ref.type].label} selecionada. Toque na porta de destino.`); }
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
    if (pending) { const p = pending; pending = null; markCompat(null); if (!(p.uid === ref.uid && p.port === ref.port)) tryConnect(p, ref); }
    else { pending = ref; markCompat(ref); }
  }
  if (e.key === 'Escape') { pending = null; markCompat(null); }
});

/* ---------- toast ---------- */
let tTimer = 0;
function toast(msg, action, fn, isErr) {
  $('tMsg').textContent = msg; $('toast').classList.toggle('err', !!isErr);
  const b = $('tAct'); b.style.display = action ? '' : 'none'; b.textContent = action || '';
  b.onclick = () => { fn && fn(); $('toast').classList.remove('show'); };
  $('toast').classList.add('show'); clearTimeout(tTimer);
  tTimer = setTimeout(() => $('toast').classList.remove('show'), action ? 5000 : 3200);
}

/* ---------- briefing ---------- */
function openBrief() {
  $('briefBody').innerHTML = `<p class="cl">${esc(F.client)}</p><h2 id="bT">${esc(F.title)}</h2><p>${esc(F.summary)}</p>
  <ul class="run">${F.rundown.map(([t, a, b]) => `<li><time>${t}</time><div><b>${esc(a)}</b><span>${esc(b)}</span></div></li>`).join('')}</ul>
  <ul class="notes">${F.notes.map((n) => `<li>${esc(n)}</li>`).join('')}</ul>
  <div class="acts"><button class="btn go" id="bStart">${seen ? 'Voltar para a bancada' : 'Começar a montagem'}</button></div>`;
  $('brief').classList.add('show'); $('bStart').focus();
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
  if (ev.allOk) {
    const diff = b.total - REF.total;
    $('resBody').innerHTML = `<p class="cl">Teste de transmissão</p><div class="big">No ar!</div>
    <p>O sinal de todas as fontes chegou na internet. O evento acontece.</p>
    <div class="cmp"><div><span>Seu setup</span><b>${brl(b.total)}</b><span>${b.items} itens</span></div><div><span>Setup de referência</span><b>${brl(REF.total)}</b><span>${REF.items} itens</span></div></div>
    <p>${diff > 0 ? `Seu setup custou ${brl(diff)} a mais que a referência. Na próxima fase o orçamento vai contar: dá para enxugar?` : 'Setup enxuto. Quando o orçamento entrar no jogo, você já está pronto.'}</p>
    <div class="acts"><button class="btn" id="rClose">Continuar ajustando</button><a class="btn go" href="${SIM_URL}" target="_blank" rel="noopener">Ir ao ar e cortar</a></div>`;
  } else {
    const fails = ev.reqs.filter((r) => !r.ok);
    $('resBody').innerHTML = `<p class="cl">Teste de transmissão</p><div class="big no">Ainda não dá para ir ao ar</div>
    <p>${fails.length} ${fails.length > 1 ? 'itens do checklist ainda falham' : 'item do checklist ainda falha'}. Os cabos com sinal chegando na internet estão piscando na bancada.</p>
    <ul class="fails">${fails.map((r) => `<li><b>${esc(r.label)}</b>${r.detail ? ` (${esc(r.detail)})` : ''}<span>${esc(r.hint)}</span></li>`).join('')}</ul>
    <div class="acts"><button class="btn go" id="rClose">Voltar para a bancada</button></div>`;
  }
  $('result').classList.add('show'); $('rClose').focus();
  $('rClose').onclick = () => $('result').classList.remove('show');
}
addEventListener('keydown', (e) => { if (e.key === 'Escape') { $('result').classList.remove('show'); if (seen) $('brief').classList.remove('show'); } });
addEventListener('resize', drawWires);

render();
if (!seen) openBrief();
document.fonts?.ready.then(drawWires);
