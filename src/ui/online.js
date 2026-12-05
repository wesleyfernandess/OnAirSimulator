// UI online: aprimoramento progressivo. Sem Supabase configurado, o jogo continua visitante.
// Não há login falso: se os serviços não existirem ou a configuração estiver vazia, a tela explica.
import { icon } from './icons.js';
import { isConfigured as supabaseConfigured } from '../services/client.js';
import { getSyncEngine } from '../services/sync.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let auth = null, rankings = null, loaded = false;
let session = null, pendingEmail = '';

async function loadServices() {
  if (loaded) return;
  loaded = true;
  try {
    const [a, r] = await Promise.all([
      import('../services/auth.js').catch(() => null),
      import('../services/rankings.js').catch(() => null),
    ]);
    auth = a;
    rankings = r;
  } catch { auth = null; rankings = null; }
}

function modal() {
  let m = document.getElementById('onlineModal');
  if (!m) {
    m = document.createElement('div');
    m.className = 'modal';
    m.id = 'onlineModal';
    m.setAttribute('role', 'dialog');
    m.setAttribute('aria-modal', 'true');
    m.setAttribute('aria-labelledby', 'onlineTitle');
    m.innerHTML = '<div class="sheet" id="onlineBody"></div>';
    document.body.appendChild(m);
    m.addEventListener('click', (e) => { if (e.target === m) close(); });
  }
  return m;
}
function close() { modal().classList.remove('show'); }
function show(html) {
  const m = modal();
  document.getElementById('onlineBody').innerHTML = html;
  m.classList.add('show');
  const first = m.querySelector('button, input, a');
  if (first) first.focus({ preventScroll: true });
}
function shell(title, kicker, body) {
  return `<p class="cl">${esc(kicker)}</p><h2 id="onlineTitle">${esc(title)}</h2>${body}
    <div class="acts"><button class="btn" id="onlineClose">Fechar</button><button class="btn" id="onlineGuest">Continuar como visitante</button></div>`;
}
function bindClose() {
  const c = document.getElementById('onlineClose');
  const g = document.getElementById('onlineGuest');
  if (c) c.onclick = close;
  if (g) g.onclick = close;
}

export async function openAuth() {
  await loadServices();
  if (!supabaseConfigured()) {
    show(shell('Conta online', 'Modo visitante',
      `<p>Este ambiente está em <b>modo visitante</b>. O Supabase ainda não foi configurado, então não há login, envio de código ou sincronização.</p>
       <p class="small muted">Seu progresso continua salvo neste navegador. Nada é enviado para a internet.</p>
       <div class="acts" style="margin-top:10px"><button class="btn ghost" id="onlineRank">${icon('star', 18)} Rankings</button></div>`));
    bindClose();
    const rank = document.getElementById('onlineRank');
    if (rank) rank.onclick = () => openRankings();
    return;
  }
  try {
    const r = await auth.getSession();
    session = r?.session || null;
  } catch { session = null; }
  if (session) {
    try { await getSyncEngine().initialize(); } catch {}
    return renderLogged();
  }
  renderLogin();
}

function renderLogin(msg = '', code = false) {
  show(shell('Entrar na sua carreira', 'Conta online',
    `<p>Entre com um código enviado ao seu e-mail. Não há senha.</p>
     <label class="small" for="onlineEmail">E-mail</label>
     <input id="onlineEmail" type="email" autocomplete="email" value="${esc(pendingEmail)}" placeholder="voce@exemplo.com" style="width:100%;margin:4px 0 10px">
     ${msg ? `<p class="small ${code ? 'muted' : ''}">${esc(msg)}</p>` : ''}
     ${code ? `<label class="small" for="onlineCode">Código recebido</label>
       <input id="onlineCode" inputmode="numeric" autocomplete="one-time-code" placeholder="000000" style="width:100%;margin:4px 0 10px">
       <button class="btn go" id="onlineVerify">Entrar no jogo</button>` : ''}
     <div class="acts" style="margin-top:10px">
       <button class="btn" id="onlineSend">Enviar código</button>
       <button class="btn ghost" id="onlineRank">${icon('star', 18)} Rankings</button>
     </div>
     <p class="small muted">O e-mail não aparece em rankings. Você pode sair e voltar ao modo visitante quando quiser.</p>`));
  bindClose();
  const send = document.getElementById('onlineSend');
  const verify = document.getElementById('onlineVerify');
  const rank = document.getElementById('onlineRank');
  if (rank) rank.onclick = () => openRankings();
  if (send) send.onclick = async () => {
    const email = (document.getElementById('onlineEmail')?.value || '').trim();
    if (!email || !email.includes('@')) return renderLogin('Informe um e-mail válido.', code);
    pendingEmail = email;
    send.disabled = true;
    try {
      const r = await auth.sendOtp(email);
      if (!r?.ok) throw new Error(r?.error || 'tente novamente');
      renderLogin('Se o e-mail estiver correto, o código chegará em instantes. Confira também o spam.', true);
    } catch (e) {
      renderLogin(`Não foi possível enviar agora: ${e?.message || 'tente novamente'}.`, code);
    }
  };
  if (verify) verify.onclick = async () => {
    const email = pendingEmail || (document.getElementById('onlineEmail')?.value || '').trim();
    const token = (document.getElementById('onlineCode')?.value || '').trim();
    if (!token) return renderLogin('Digite o código recebido.', true);
    try {
      const r = await auth.verifyOtp(email, token);
      if (!r?.ok) throw new Error(r?.error || 'código inválido ou expirado');
      session = r.session || null;
      try { await getSyncEngine().initialize(); } catch {}
      renderLogged();
    } catch (e) {
      renderLogin(`Código inválido ou expirado: ${e?.message || 'tente novamente'}.`, true);
    }
  };
}

function renderLogged() {
  const email = session?.user?.email || 'conta conectada';
  const engine = getSyncEngine();
  const st = engine.getStatus(), reason = engine.getStatusReason(), conflict = engine.getConflict();
  const labels = {
    cloud: 'Sincronizado na nuvem.', saving: 'Salvando na nuvem…', local: 'Somente neste navegador.',
    offline: 'Offline: alterações locais aguardando conexão.', error: 'Falha de sincronização.'
  };
  const migrar = st === 'local' && reason === 'migration-required';
  const conflito = conflict ? `<div class="note" style="margin-top:10px"><b>Conflito de progresso.</b><p class="small">Existe progresso local e outro na nuvem. Escolha explicitamente qual manter; nada será sobrescrito sozinho.</p>
    <div class="acts"><button class="btn" id="onlineKeepLocal">Manter deste navegador</button><button class="btn" id="onlineUseCloud">Usar o da nuvem</button></div></div>` : '';
  show(shell('Conta conectada', 'Online',
    `<p>Conectado como <b>${esc(email)}</b>.</p>
     <p class="small"><b>Progresso:</b> ${esc(labels[st] || st)}</p>
     ${migrar ? `<button class="btn go" id="onlineMigrate">Enviar progresso deste navegador</button>` : ''}
     ${conflito}
     <p class="small muted">Rankings oficiais só aparecem depois de partidas validadas no servidor.</p>
     <div class="acts" style="margin-top:10px">
       <button class="btn" id="onlineRank">${icon('star', 18)} Rankings</button>
       <button class="btn" id="onlineSignOut">Sair da conta</button>
     </div>`));
  bindClose();
  const rank = document.getElementById('onlineRank');
  if (rank) rank.onclick = () => openRankings();
  const out = document.getElementById('onlineSignOut');
  if (out) out.onclick = async () => { try { await auth.signOut(); } catch {} session = null; renderLogin('Você saiu. O progresso local continua neste navegador.'); };
  const migrate = document.getElementById('onlineMigrate');
  if (migrate) migrate.onclick = async () => {
    migrate.disabled = true;
    const r = await engine.migrate({ confirm: true });
    renderLogged();
    if (!r?.ok && r?.reason === 'conflict') return;
  };
  const keep = document.getElementById('onlineKeepLocal');
  if (keep) keep.onclick = async () => { await engine.resolveConflict('local'); renderLogged(); };
  const cloud = document.getElementById('onlineUseCloud');
  if (cloud) cloud.onclick = async () => { await engine.resolveConflict('cloud'); renderLogged(); };
}

export async function openRankings() {
  await loadServices();
  let rows = [];
  if (rankings && supabaseConfigured()) {
    try { rows = await rankings.fetchLeaderboard({ pageSize: 20, orderBy: 'score' }); } catch { rows = []; }
    if (!Array.isArray(rows)) rows = Array.isArray(rows?.data) ? rows.data : [];
  }
  const body = rows.length
    ? `<table class="small" style="width:100%;border-collapse:collapse"><thead><tr><th align="left">#</th><th align="left">Jogador</th><th align="right">Score</th><th align="right">Estrelas</th></tr></thead><tbody>${rows.map((r, i) => `<tr><td>${esc(r.position ?? i + 1)}</td><td>${esc(r.display_name || r.handle || 'Jogador')}</td><td align="right">${esc(r.score ?? '—')}</td><td align="right">${esc(r.best_stars ?? '—')}</td></tr>`).join('')}</tbody></table>`
    : `<p>Rankings oficiais ainda não estão disponíveis neste ambiente.</p><p class="small muted">Eles exigem Supabase configurado, partidas validadas no servidor e um projeto autorizado. Nenhum resultado local é enviado como ranking.</p>`;
  show(shell('Rankings', 'Competição', body));
  bindClose();
  const rank = document.getElementById('onlineRank');
  if (!rank) return;
}

export function mountOnlineButton(btn) {
  if (!btn) return;
  btn.onclick = () => openAuth();
}

if (typeof window !== 'undefined') window.OnAirOnline = { openAuth, openRankings };
