// Painel de recordes e certificações: lê a carreira local e as fases existentes.
// Módulo independente: não altera carreira, fases, Supabase nem a bancada.
import { ALL_PHASES } from '../data/briefings.js';
import { CERTIFICATIONS } from '../data/certifications.js';
import { levelFor } from '../engine/graph.js';
import { nextRoleHint, phaseUnlocked, missingRequirements } from '../data/career.js';

const MODAL_ID = 'onair-records';
const STYLE_ID = 'onair-records-style';
const CAREER_KEY = 'onair-carreira-v1';
let lastFocus = null;

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[c]));
const money = (n) => (n < 0 ? '-\u00a0' : '') + '$\u00a0' + Math.abs(Number(n) || 0).toLocaleString('pt-BR');

const CSS = `
#${MODAL_ID}{z-index:31}
#${MODAL_ID} .sheet.orc-sheet{max-width:760px;max-height:calc(100vh - 32px);max-height:calc(100svh - 32px);overflow:auto;position:relative;outline:none}
.orc-close{position:absolute;top:10px;right:10px;min-width:44px;min-height:44px;padding:0 12px;border-radius:9px;border:1px solid var(--line);background:var(--card);color:var(--ink);font:600 15px Barlow,sans-serif;cursor:pointer}
.orc-close:hover,.orc-close:focus-visible{border-color:var(--amb);color:var(--amb);outline:none}
.orc-head{padding-right:76px}
.orc-stats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin:14px 0}
@media(max-width:620px){.orc-stats{grid-template-columns:repeat(2,minmax(0,1fr))}.orc-head{padding-right:64px}}
.orc-stat{background:var(--card);border:1px solid var(--line);border-radius:10px;padding:9px 11px;min-width:0}
.orc-stat span{display:block;color:var(--mute);font-size:11px;text-transform:uppercase;letter-spacing:.06em}
.orc-stat b{display:block;font:700 25px/1.15 "Barlow Condensed",sans-serif;overflow-wrap:anywhere}
.orc-stat small{display:block;color:var(--mute);font-size:12px;margin-top:2px}
.orc-empty{margin:12px 0;padding:10px 12px;border:1px dashed #4a525e;border-radius:10px;background:#1b2128;color:#c3cad4;font-size:14px;line-height:1.45}
.orc-empty b{color:var(--amb)}
.orc-sec{margin:16px 0 0}
.orc-sec h3{margin:0 0 8px;font:700 22px/1.1 "Barlow Condensed",sans-serif}
.orc-sec h4{margin:12px 0 6px;font:600 10px "Barlow Condensed",sans-serif;text-transform:uppercase;letter-spacing:.06em;color:var(--mute)}
.orc-certs{display:grid;grid-template-columns:1fr 1fr;gap:8px}
@media(max-width:620px){.orc-certs{grid-template-columns:1fr}}
.orc-cert{background:var(--card);border:1px solid var(--line);border-radius:10px;padding:9px 11px;min-width:0}
.orc-cert.earned{border-color:#2c6b45;background:#16261c}
.orc-cert-head{display:flex;align-items:center;gap:7px;flex-wrap:wrap}
.orc-cert-head b{font:600 17px/1.15 "Barlow Condensed",sans-serif}
.orc-badge{font:600 12px "Barlow Condensed",sans-serif;border:1px solid var(--line);border-radius:999px;padding:1px 7px;color:var(--mute);white-space:nowrap}
.orc-cert.earned .orc-badge{border-color:#2c6b45;color:var(--grn)}
.orc-cert p{margin:5px 0 6px;color:var(--mute);font-size:12px;line-height:1.35}
.orc-bar{height:7px;border-radius:4px;background:#2b3139;overflow:hidden}
.orc-bar i{display:block;height:100%;background:var(--amb);border-radius:4px}
.orc-cert.earned .orc-bar i{background:var(--grn)}
.orc-pl{display:block;color:var(--mute);font-size:12px;margin-top:4px}
.orc-miss{display:block;color:#b9c1cc;font-size:12px;line-height:1.35;margin-top:3px}
.orc-certs-empty{color:var(--mute);font-size:13px;margin:6px 0}
.orc-miles{list-style:none;padding:0;margin:0;display:grid;gap:7px}
.orc-miles li{background:var(--card);border:1px solid var(--line);border-left:3px solid var(--amb);border-radius:8px;padding:8px 10px}
.orc-miles b{display:block;font:600 17px/1.15 "Barlow Condensed",sans-serif}
.orc-miles span{display:block;color:var(--mute);font-size:13px;line-height:1.35;margin-top:2px}
.orc-foot{margin-top:18px;display:flex;justify-content:flex-end;gap:10px}
`;

function ensureStyle() {
  if (document.getElementById(STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = CSS;
  document.head.appendChild(style);
}

function ensureModal() {
  ensureStyle();
  let modal = document.getElementById(MODAL_ID);
  if (modal) return modal;
  modal = document.createElement('div');
  modal.className = 'modal';
  modal.id = MODAL_ID;
  modal.setAttribute('role', 'dialog');
  modal.setAttribute('aria-modal', 'true');
  modal.setAttribute('aria-labelledby', 'orcTitle');
  modal.innerHTML = '<div class="sheet orc-sheet" id="orcSheet" tabindex="-1"></div>';
  modal.addEventListener('click', (e) => { if (e.target === modal) closeRecords(); });
  document.body.appendChild(modal);
  return modal;
}

const isOpen = () => document.getElementById(MODAL_ID)?.classList.contains('show');

function readCareer() {
  try {
    const raw = JSON.parse(localStorage.getItem(CAREER_KEY));
    return raw && typeof raw === 'object' ? raw : null;
  } catch { return null; }
}

function normalizeCareer(career) {
  if (!career || typeof career !== 'object') return null;
  return {
    ...career,
    xp: Number.isFinite(Number(career.xp)) ? Math.max(0, Number(career.xp)) : 0,
    money: Number.isFinite(Number(career.money)) ? Number(career.money) : 0,
    phases: career.phases && typeof career.phases === 'object' && !Array.isArray(career.phases) ? career.phases : {},
  };
}

function normalizeCerts(list, career, labelOf) {
  return (Array.isArray(list) ? list : []).map((cert, i) => {
    const phases = Array.isArray(cert.phases) ? cert.phases.filter((id) => typeof id === 'string') : null;
    const total = phases ? phases.length : Math.max(0, Number(cert.total) || 0);
    const done = phases
      ? phases.filter((id) => starsOf(career, id) > 0).length
      : Math.max(0, Math.min(total, Number(cert.count) || 0));
    const earned = phases ? total > 0 && done >= total : Boolean(cert.earned) || (total > 0 && done >= total);
    const missing = phases
      ? phases.filter((id) => starsOf(career, id) <= 0)
      : Array.isArray(cert.missing) ? cert.missing : [];
    return {
      id: cert.id || `cert-${i}`,
      name: cert.name || cert.id || `Certificação ${i + 1}`,
      desc: cert.desc || '',
      color: cert.color || 'amber',
      count: Math.min(done, total || done),
      total,
      earned,
      missing: missing.map((id) => labelOf(id)),
    };
  });
}

function starsOf(career, id) {
  const entry = career?.phases?.[id];
  if (!entry || typeof entry !== 'object') return 0;
  return Math.max(0, Math.min(3, Number(entry.bestStars) || 0));
}

function short(list, max = 3) {
  if (!list.length) return '';
  const head = list.slice(0, max).join(', ');
  return list.length > max ? `${head} e mais ${list.length - max}` : head;
}

function statsOf(career, phases) {
  const stars = phases.reduce((sum, p) => sum + starsOf(career, p.id), 0);
  const done = phases.filter((p) => starsOf(career, p.id) > 0).length;
  let bestProfit = 0;
  for (const entry of Object.values(career?.phases || {})) {
    if (entry && typeof entry === 'object') bestProfit = Math.max(bestProfit, Number(entry.bestProfit) || 0);
  }
  return { stars, done, bestProfit, maxStars: phases.length * 3, level: levelFor(career?.xp || 0) };
}

function certCard(cert) {
  const pct = cert.total ? Math.round((cert.count / cert.total) * 100) : 0;
  return `<article class="orc-cert ${cert.earned ? 'earned' : 'pending'}" data-cert="${esc(cert.id)}" data-state="${cert.earned ? 'earned' : 'pending'}">
    <div class="orc-cert-head"><span class="orc-badge">${cert.earned ? 'Obtida' : 'Pendente'}</span><b>${esc(cert.name)}</b></div>
    ${cert.desc ? `<p>${esc(cert.desc)}</p>` : ''}
    <div class="orc-bar" role="progressbar" aria-label="Progresso da certificação ${esc(cert.name)}" aria-valuemin="0" aria-valuemax="${cert.total}" aria-valuenow="${cert.count}"><i style="width:${pct}%"></i></div>
    <span class="orc-pl">${cert.total ? `${cert.count} de ${cert.total} fases` : 'Sem fases definidas'}</span>
    ${!cert.earned && cert.missing.length ? `<span class="orc-miss">Faltam: ${esc(short(cert.missing))}</span>` : ''}
  </article>`;
}

function milestones(career, phases, certs) {
  const out = [];
  if (!career) {
    return [{ title: 'Começar a carreira', detail: 'Conclua a primeira fase para registrar estrelas, XP, lucro e certificações.' }];
  }
  const lv = levelFor(career.xp);
  const need = Math.max(0, lv.xpForNext - lv.xpInLevel);
  out.push({
    title: `Nível ${lv.level + 1}`,
    detail: need > 0 ? `Faltam ${need} XP para subir de nível.` : 'XP do próximo nível já completo.',
  });

  const hint = nextRoleHint(career, lv.level);
  if (hint) {
    const parts = [];
    if (hint.missing.length) parts.push(`concluir ${short(hint.missing.map((id) => phases.find((p) => p.id === id)?.title || id), 2)}`);
    if (hint.levels > 0) parts.push(`subir ${hint.levels} ${hint.levels === 1 ? 'nível' : 'níveis'}`);
    out.push({
      title: `Próximo cargo: ${hint.role}`,
      detail: parts.length ? `Para promover: ${parts.join(' e ')}.` : 'Requisitos já cumpridos.',
    });
  }

  const pend = certs
    .filter((c) => !c.earned && c.total > c.count)
    .sort((a, b) => (b.count / b.total) - (a.count / a.total))[0];
  if (pend) {
    out.push({
      title: `Certificação mais próxima: ${pend.name}`,
      detail: `Faltam ${pend.total - pend.count} ${pend.total - pend.count === 1 ? 'fase' : 'fases'} (${pend.count} de ${pend.total}).`,
    });
  }

  const next = phases.find((p) => starsOf(career, p.id) === 0);
  if (next) {
    const open = phaseUnlocked(career, next, lv.level);
    const falta = missingRequirements(career, next);
    const detail = open
      ? 'Disponível para jogar.'
      : falta.length
        ? `Conclua antes: ${short(falta.map((id) => phases.find((p) => p.id === id)?.title || id), 2)}.`
        : `Libera no nível ${next.minLevel ?? 1}.`;
    out.push({ title: `Próxima fase: ${next.title || next.id}`, detail });
  } else if (phases.length) {
    out.push({ title: 'Campanha concluída', detail: 'Todas as fases conhecidas já foram concluídas.' });
  }
  return out;
}

export function openRecords(data = {}) {
  const modal = ensureModal();
  const sheet = document.getElementById('orcSheet');
  const input = data && typeof data === 'object' ? data : {};
  const phases = Array.isArray(input.phases) ? input.phases : ALL_PHASES;
  const career = normalizeCareer('career' in input ? input.career : readCareer());
  const providedCerts = Array.isArray(input.certifications)
    ? input.certifications
    : Array.isArray(input.certifications?.state) ? input.certifications.state : CERTIFICATIONS;
  const phaseById = new Map(phases.map((p) => [p.id, p]));
  const labelOf = (id) => phaseById.get(id)?.title || id;
  const certs = normalizeCerts(providedCerts, career, labelOf);
  const st = statsOf(career, phases);
  const earned = certs.filter((c) => c.earned);
  const pending = certs.filter((c) => !c.earned);
  const miles = milestones(career, phases, certs);

  const empty = !career
    ? 'Nenhuma carreira encontrada neste navegador. <b>Jogue a primeira fase</b> para começar a registrar recordes e certificações.'
    : st.done === 0
      ? 'Nenhuma fase concluída ainda. <b>Suas estrelas, lucro e certificações</b> aparecem aqui depois da primeira transmissão.'
      : '';

  lastFocus = document.activeElement;
  sheet.innerHTML = `<header class="orc-head"><p class="cl">Carreira da produtora</p><h2 id="orcTitle">Recordes e certificações</h2></header>
    <div class="orc-stats">
      <div class="orc-stat"><span>Total de estrelas</span><b data-stat="stars">${st.stars}</b><small>de ${st.maxStars}</small></div>
      <div class="orc-stat"><span>Fases concluídas</span><b data-stat="phases">${st.done}</b><small>de ${phases.length}</small></div>
      <div class="orc-stat"><span>Melhor lucro</span><b data-stat="profit">${esc(money(st.bestProfit))}</b><small>por fase</small></div>
      <div class="orc-stat"><span>Nível</span><b data-stat="level">${st.level.level}</b><small>${st.level.xpInLevel} / ${st.level.xpForNext} XP</small></div>
    </div>
    ${empty ? `<div class="orc-empty" id="orcEmpty" role="status">${empty}</div>` : ''}
    <section class="orc-sec" aria-labelledby="orcCertsTitle">
      <h3 id="orcCertsTitle">Certificações</h3>
      <h4>Obtidas (${earned.length})</h4>
      ${earned.length ? `<div class="orc-certs">${earned.map(certCard).join('')}</div>` : '<p class="orc-certs-empty" id="orcNoEarned">Nenhuma certificação obtida ainda.</p>'}
      <h4>Pendentes (${pending.length})</h4>
      ${pending.length ? `<div class="orc-certs">${pending.map(certCard).join('')}</div>` : '<p class="orc-certs-empty">Todas as certificações foram obtidas.</p>'}
    </section>
    <section class="orc-sec" aria-labelledby="orcMilesTitle">
      <h3 id="orcMilesTitle">Próximos marcos</h3>
      <ul class="orc-miles" id="orcMilestones">${miles.map((m) => `<li><b>${esc(m.title)}</b><span>${esc(m.detail)}</span></li>`).join('')}</ul>
    </section>
    <div class="orc-foot"><button class="btn" id="orcClose" type="button">Fechar</button></div>`;

  modal.classList.add('show');
  const btn = document.getElementById('orcClose');
  if (btn) btn.onclick = closeRecords;
  sheet.focus();
}

export function closeRecords() {
  const modal = document.getElementById(MODAL_ID);
  if (!modal || !modal.classList.contains('show')) return;
  modal.classList.remove('show');
  if (lastFocus?.isConnected && typeof lastFocus.focus === 'function') {
    try { lastFocus.focus(); } catch {}
  }
  lastFocus = null;
}

function onKeydown(e) {
  if (!isOpen()) return;
  if (e.key === 'Escape') {
    e.preventDefault();
    e.stopPropagation();
    closeRecords();
    return;
  }
  if (e.key !== 'Tab') return;
  const modal = document.getElementById(MODAL_ID);
  const focusable = [...modal.querySelectorAll('button:not([disabled]),[href],input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])')]
    .filter((el) => el.offsetParent !== null || el === document.activeElement);
  if (!focusable.length) { e.preventDefault(); document.getElementById('orcSheet')?.focus(); return; }
  const first = focusable[0], last = focusable[focusable.length - 1];
  if (e.shiftKey && (document.activeElement === first || document.activeElement === document.getElementById('orcSheet'))) {
    e.preventDefault(); last.focus();
  } else if (!e.shiftKey && document.activeElement === last) {
    e.preventDefault(); first.focus();
  }
}

document.addEventListener('keydown', onKeydown, true);

if (typeof window !== 'undefined') window.OnAirRecords = { open: openRecords };
