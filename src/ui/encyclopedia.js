// Enciclopédia de equipamentos: ficha didática derivada do próprio catálogo.
// Nada é copiado: nome, descrição, preço, portas e papéis vêm de equipment.js,
// ports.js e roles.js. O módulo não toca no DOM ao carregar, então também roda em Node (testes).
import { EQUIPMENT, CATEGORIES } from '../data/equipment.js';
import { departmentById, categoryById } from '../data/taxonomy.js';
import { PORTS } from '../data/ports.js';
import { ROLES } from '../data/roles.js';
import { icon } from './icons.js';

const HINT_LIMIT = 6; // nomes mostrados por tipo de porta; o restante vira "e mais N"

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const money = (n) => (n == null ? '—' : '$ ' + Number(n).toLocaleString('pt-BR'));
const norm = (s) => String(s ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const opposite = (dir) => (dir === 'in' ? 'out' : 'in');

// Categorias na ordem do catálogo + as que só existem nos itens fixos do local (ex.: Local).
export const CATS = [...new Set([...CATEGORIES, ...EQUIPMENT.map((e) => e.cat)])];

// Agrupa as portas por direção e tipo: uma mesa com 16 XLR vira uma linha "ENTRA XLR ×16".
// extra = rótulos próprios daquele equipamento (ex.: "Master PGM", "Aux (retorno)").
export function groupPorts(equipment) {
  const groups = new Map();
  for (const port of equipment.ports || []) {
    const key = `${port.dir}:${port.type}`;
    if (!groups.has(key)) groups.set(key, { dir: port.dir, type: port.type, ports: [] });
    groups.get(key).ports.push(port);
  }
  const order = { in: 0, out: 1 };
  return [...groups.values()]
    .sort((a, b) => order[a.dir] - order[b.dir] || String(PORTS[a.type]?.label).localeCompare(String(PORTS[b.type]?.label)))
    .map((g) => {
      const doc = PORTS[g.type] || { label: g.type.toUpperCase(), color: '#8d96a3' };
      const n = g.ports.length;
      const defaults = n === 1 ? [doc.label] : Array.from({ length: n }, (_, i) => `${doc.label} ${i + 1}`);
      return {
        dir: g.dir,
        type: g.type,
        doc,
        count: n,
        req: g.ports.some((p) => p.req),
        extra: g.ports.map((p) => p.label).filter((label) => !defaults.includes(label)),
      };
    });
}

// Equipamentos do catálogo que têm a porta oposta deste tipo: são os destinos possíveis do cabo.
export function partnersOf(id, type, dir) {
  const want = opposite(dir);
  return EQUIPMENT.filter((e) => e.id !== id && (e.ports || []).some((p) => p.dir === want && p.type === type))
    .map((e) => ({ id: e.id, name: e.name, fixed: !!e.fixed }));
}

// Ficha pronta para a UI. `search` já normalizado para a busca livre (nome, papel, porta, cabo).
export function entryFor(e) {
  const roles = (e.roles || []).map((id) => ({ id, desc: ROLES[id] || '' }));
  const ports = groupPorts(e);
  const dep = departmentById(e.department), cat = categoryById(e.department, e.category);
  return {
    id: e.id,
    name: e.name,
    cat: e.cat,
    department: e.department,
    departmentName: dep?.name || e.department || '',
    category: e.category,
    categoryName: cat?.name || e.category || '',
    subcategory: e.subcategory,
    kind: e.kind,
    tier: e.tier,
    capacity: e.capacity,
    desc: e.desc,
    price: e.price,
    fixed: !!e.fixed,
    img: e.img || null,
    icon: e.icon || null,
    roles,
    ports,
    search: norm([
      e.name, e.desc, e.cat, e.id, e.department, e.category, e.subcategory, e.tier,
      (e.roles || []).join(' '),
      roles.map((r) => r.desc).join(' '),
      (e.ports || []).map((p) => `${p.label} ${PORTS[p.type]?.label || ''} ${PORTS[p.type]?.cable || ''}`).join(' '),
    ].join(' ')),
  };
}

export const ENTRIES = EQUIPMENT.map(entryFor);
export const entryById = (id) => ENTRIES.find((e) => e.id === id) || null;

// Glossário derivado: cada tipo de cabo/conexão com a explicação de ports.js e quantos itens usam.
export const PORT_TYPES = Object.entries(PORTS).map(([id, p]) => ({
  id,
  label: p.label,
  color: p.color,
  cable: p.cable,
  cost: p.cost,
  desc: p.desc,
  count: EQUIPMENT.filter((e) => (e.ports || []).some((port) => port.type === id)).length,
}));

// Filtros da consulta: texto livre, categoria e tipo de porta. Sem base paralela: filtra ENTRIES.
export function filterEntries({ q = '', cat = 'all', type = 'all' } = {}) {
  const term = norm(q.trim());
  return ENTRIES.filter((e) => (cat === 'all' || e.cat === cat)
    && (type === 'all' || e.ports.some((g) => g.type === type))
    && (!term || e.search.includes(term)));
}

/* ---------- tela ---------- */
const state = { q: '', cat: 'all', type: 'all', sel: ENTRIES[0]?.id || null };

const art = (e, size) => (e.img
  ? `<img class="ec-art" src="assets/icons/${esc(e.img)}.webp" width="${size}" height="${size}" alt="" loading="lazy" decoding="async">`
  : icon(e.icon || 'conv', Math.round(size * 0.72)));

function shell() {
  const selectable = EQUIPMENT.filter((e) => !e.fixed).length;
  return `<div class="ec-head">
      <div><p class="cl">Consulta do catálogo</p><h2 id="eT">Enciclopédia de equipamentos</h2></div>
      <button class="btn" id="eClose" type="button">Fechar</button>
    </div>
    <p class="small muted ec-note">Mesmos dados da bancada: <b>${EQUIPMENT.length}</b> equipamentos (${selectable} selecionáveis e ${EQUIPMENT.length - selectable} fixos do local), <b>${PORT_TYPES.length}</b> tipos de porta e <b>${Object.keys(ROLES).length}</b> papéis. Não existe uma segunda base de equipamentos.</p>
    <div class="ec-controls">
      <input id="eSearch" type="search" placeholder="Buscar nome, papel, porta ou cabo…" aria-label="Buscar na enciclopédia" autocomplete="off" value="${esc(state.q)}">
      <select id="eCat" aria-label="Filtrar por categoria"><option value="all">Todas as categorias</option>${CATS.map((c) => `<option value="${esc(c)}">${esc(c)}</option>`).join('')}</select>
      <select id="eType" aria-label="Filtrar por tipo de porta"><option value="all">Qualquer porta</option>${PORT_TYPES.map((t) => `<option value="${esc(t.id)}">${esc(t.label)}</option>`).join('')}</select>
      <span class="tag" id="eCount" aria-live="polite">—</span>
    </div>
    <div class="ec-body">
      <div class="ec-listwrap"><ul class="ec-list" id="eList" aria-label="Equipamentos do catálogo"></ul><p class="ec-empty" id="eEmpty" hidden>Nenhum equipamento combina com essa busca.</p></div>
      <article class="ec-card" id="eCard" aria-live="polite"></article>
    </div>
    <details class="ec-gloss"><summary>Glossário dos cabos e conexões (${PORT_TYPES.length})</summary>
      <ul>${PORT_TYPES.map((t) => `<li><span class="dot" style="--c:${t.color}"></span><b>${esc(t.label)}</b> · ${esc(t.desc)} <span class="muted">(${esc(t.cable)}; usado em ${t.count} equipamentos)</span></li>`).join('')}</ul>
    </details>`;
}

function listHtml(list) {
  return list.map((e) => `<li><button type="button" class="ec-item" data-pick="${esc(e.id)}" aria-current="${e.id === state.sel ? 'true' : 'false'}">
      <span class="ec-th">${art(e, 40)}</span>
      <span><b>${esc(e.name)}</b><small>${esc(e.cat)}${e.fixed ? ' · fixo do local' : ' · ' + money(e.price)}</small></span>
    </button></li>`).join('');
}

function cardHtml(e) {
  if (!e) return '<p class="ec-empty">Escolha um equipamento na lista para ver a ficha.</p>';
  const roles = e.roles.length
    ? `<div class="ec-roles">${e.roles.map((r) => `<button type="button" class="ec-role" data-role="${esc(r.id)}" title="Filtrar por este papel"><b>${esc(r.id)}</b><small>${esc(r.desc)}</small></button>`).join('')}</div>`
    : '<p class="ec-empty">Sem papel de requisito: é item de apoio (suporte, equipe ou peça).</p>';
  const ports = e.ports.length
    ? `<ul class="ec-ports">${e.ports.map((g) => {
      const doc = g.doc;
      const partners = partnersOf(e.id, g.type, g.dir);
      const names = partners.slice(0, HINT_LIMIT).map((p) => p.name).join(', ');
      const more = partners.length > HINT_LIMIT ? ` e mais ${partners.length - HINT_LIMIT}` : '';
      return `<li class="ec-port" style="--c:${doc.color || '#8d96a3'}">
          <span class="k">${g.dir === 'in' ? 'ENTRA' : 'SAI'}</span>
          <span class="dot"></span>
          <span class="lbl"><b>${esc(doc.label || g.type)}</b> ×${g.count}${g.extra.length ? ` · ${g.extra.map((x) => esc(x)).join(', ')}` : ''}</span>
          <span class="req">${g.req ? 'obrigatória' : ''}</span>
          <p>${esc(doc.desc || '')}${doc.cable ? ` Cabo: ${esc(doc.cable)}.` : ''}</p>
          <p class="ec-hint">${partners.length ? `${g.dir === 'in' ? 'Recebe de' : 'Liga em'}: ${names}${more}.` : 'Nenhum outro equipamento do catálogo tem a porta oposta deste tipo.'}</p>
        </li>`;
    }).join('')}</ul>`
    : '<p class="ec-empty">Sem portas: não transporta sinal. Serve de apoio, suporte ou equipe na bancada.</p>';
  const notes = [];
  if (e.fixed) notes.push('Fixo do local: já vem na bancada, não ocupa vaga do catálogo e não entra no aluguel.');
  if (!e.ports.length) notes.push('Não entra na checagem de sinal: não precisa de cabo nem fica "no ar" sozinho.');
  if (e.ports.some((g) => g.req)) notes.push('Tem entrada obrigatória: sem ela o equipamento fica apagado e o sinal não atravessa.');
  if (e.ports.some((g) => g.dir === 'out' && g.type !== 'ac')) notes.push('Equipamento ativo repassa o sinal das entradas para as saídas: o cabo continua a partir daqui.');
  return `<div class="ec-top">
      <div class="ec-thbig">${art(e, 64)}</div>
      <div><span class="tag">${esc(e.departmentName)}</span> <span class="tag">${esc(e.categoryName)}</span> <span class="tag">${esc(e.subcategory)}</span>${e.fixed ? ' <span class="tag warn">fixo do local</span>' : ''}
        <h3>${esc(e.name)}</h3>
        <p class="ec-desc">${esc(e.desc)}</p>
        <p class="ec-price">${esc(e.tier)}${e.capacity ? ` · ${esc(e.capacity)}` : ''}${e.fixed ? ' · sem diária: vem do local' : ` · diária de referência: ${money(e.price)}`}</p>
      </div>
    </div>
    <section class="ec-sec"><h4>Papéis no jogo</h4>${roles}</section>
    <section class="ec-sec"><h4>Portas e conexões</h4>${ports}</section>
    <section class="ec-sec"><h4>Como a bancada trata este item</h4><ul class="ec-notes">${notes.map((n) => `<li>${esc(n)}</li>`).join('')}</ul></section>`;
}

function currentList() { return filterEntries(state); }

function renderList() {
  const list = currentList();
  const el = document.getElementById('eList');
  if (!el) return;
  el.innerHTML = listHtml(list);
  document.getElementById('eEmpty').hidden = list.length > 0;
  document.getElementById('eCount').textContent = `${list.length} de ${ENTRIES.length}`;
  if (!list.some((e) => e.id === state.sel)) state.sel = list[0]?.id || null;
}

function pick(id) {
  state.sel = id;
  document.querySelectorAll('#eList [data-pick]').forEach((b) => b.setAttribute('aria-current', String(b.dataset.pick === id)));
  const card = document.getElementById('eCard');
  if (card) card.innerHTML = cardHtml(entryById(id));
}

function fill() {
  renderList();
  pick(state.sel || currentList()[0]?.id);
}

export function openEncyclopedia() {
  const modal = document.getElementById('encyclopedia');
  const body = document.getElementById('encyclopediaBody');
  if (!modal || !body) return;
  body.innerHTML = shell();
  const search = document.getElementById('eSearch');
  const cat = document.getElementById('eCat');
  const type = document.getElementById('eType');
  cat.value = state.cat;
  type.value = state.type;
  search.addEventListener('input', () => { state.q = search.value; renderList(); pick(state.sel || currentList()[0]?.id); });
  cat.addEventListener('change', () => { state.cat = cat.value; renderList(); pick(state.sel || currentList()[0]?.id); });
  type.addEventListener('change', () => { state.type = type.value; renderList(); pick(state.sel || currentList()[0]?.id); });
  document.getElementById('eList').addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-pick]');
    if (b) pick(b.dataset.pick);
  });
  document.getElementById('eCard').addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-role]');
    if (!b) return;
    state.q = b.dataset.role;
    search.value = state.q;
    renderList();
    pick(state.sel || currentList()[0]?.id);
    search.focus({ preventScroll: true });
  });
  document.getElementById('eClose').onclick = closeEncyclopedia;
  // Clique no fundo fecha; atribuição direta evita empilhar ouvintes a cada abertura.
  modal.onclick = (ev) => { if (ev.target === modal) closeEncyclopedia(); };
  fill();
  modal.scrollTop = 0;
  modal.classList.add('show');
  search.focus({ preventScroll: true });
}

export function closeEncyclopedia() {
  const modal = document.getElementById('encyclopedia');
  if (!modal || !modal.classList.contains('show')) return;
  modal.classList.remove('show');
  // Origem agora vive no drawer; se ele fechou, devolve o foco para o botão
  // Ferramentas, que é o caminho visível de volta àquela funcionalidade.
  const origin = document.getElementById('bEncy');
  if (origin && origin.getClientRects().length) origin.focus({ preventScroll: true });
  else document.getElementById('bFerramentas')?.focus({ preventScroll: true });
}

export const encyclopediaOpen = () => !!document.getElementById('encyclopedia')?.classList.contains('show');
