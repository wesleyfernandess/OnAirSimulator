// Host/abertura da frente de replay. Este módulo NÃO incorpora o simulador:
// ele verifica se `simulador-replay/` está disponível no servidor local e,
// quando não está, mostra honestamente o estado "frente externa não incorporada
// nesta branch" com o link do PR #33. Nenhuma partida é criada por aqui.
//
// O DOM é injetado: o Node testa as funções puras com objetos falsos e a página
// chama mountReplayHost com o document real. Nenhum CSS é importado via JS.

import {
  REPLAY_CONTRACT, REPLAY_FRONT_PATH, REPLAY_PR_URL, REPLAY_ABSENT_MESSAGE,
  sessionNonce, toStationCommand
} from '../data/sports-adapter.js';
import { dispatch as dispatchStationEvent } from './operation-stations.js';

export { REPLAY_PR_URL, REPLAY_FRONT_PATH } from '../data/sports-adapter.js';
export const HOST_CONTRACT = 'onair.replay.host/1';
export const ABSENT_MESSAGE = REPLAY_ABSENT_MESSAGE;
export const HOST_STATUS = Object.freeze({ AVAILABLE: 'available', ABSENT: 'absent' });

const textOf = (value, fallback = '') => {
  const s = String(value ?? '').trim();
  return s || fallback;
};

// Sonda a existência real da frente. Uma resposta 200 de SPA fallback não basta:
// exigimos a marca de identidade da página (`Sports Engine` ou os módulos da frente).
export async function probeReplayFront({
  fetchImpl = globalThis.fetch,
  baseUrl = globalThis.location?.href || 'http://localhost/',
  path = REPLAY_FRONT_PATH
} = {}) {
  let url = '';
  try {
    url = new URL(path, baseUrl).toString();
  } catch (error) {
    return { status: HOST_STATUS.ABSENT, url: path, reason: 'base inválida', marker: false };
  }
  if (typeof fetchImpl !== 'function') {
    return { status: HOST_STATUS.ABSENT, url, reason: 'fetch indisponível', marker: false };
  }
  try {
    const response = await fetchImpl(url, { method: 'GET', cache: 'no-store' });
    if (!response?.ok) {
      return { status: HOST_STATUS.ABSENT, url, reason: `HTTP ${response?.status ?? 'sem resposta'}`, marker: false };
    }
    const body = typeof response.text === 'function' ? await response.text() : '';
    const marker = /Sports Engine|simulador-replay\/src\//i.test(String(body));
    return {
      status: marker ? HOST_STATUS.AVAILABLE : HOST_STATUS.ABSENT,
      url,
      reason: marker ? 'marca da frente encontrada' : 'resposta sem marca da frente',
      marker
    };
  } catch (error) {
    return { status: HOST_STATUS.ABSENT, url, reason: textOf(error?.message, 'falha ao verificar'), marker: false };
  }
}

// Viewmodel puro: mesmo estado + nonce => mesmo objeto. `integrated` é sempre
// false: detectar arquivos locais não equivale a ter sessão compartilhada ativa.
export function replayHostView(status = HOST_STATUS.ABSENT, options = {}) {
  const available = status === HOST_STATUS.AVAILABLE;
  const prUrl = textOf(options.prUrl, REPLAY_PR_URL);
  const frontUrl = textOf(options.frontUrl);
  return {
    contract: HOST_CONTRACT,
    replayContract: REPLAY_CONTRACT,
    nonce: sessionNonce(options.nonceContext || options),
    status: available ? HOST_STATUS.AVAILABLE : HOST_STATUS.ABSENT,
    integrated: false,
    badge: available ? 'FRONTE LOCAL DETECTADA' : 'NÃO INCORPORADO',
    title: available ? 'Frente de replay encontrada no servidor local' : 'Replay não incorporado nesta branch',
    message: available
      ? 'A pasta simulador-replay/ respondeu localmente. A integração real ainda depende de uma sessão compartilhada; este host não inicia partida.'
      : ABSENT_MESSAGE,
    link: { href: prUrl, label: 'Abrir PR #33', target: '_blank', rel: 'noopener noreferrer' },
    frontLink: frontUrl ? { href: frontUrl, label: 'Abrir frente local', target: '_blank', rel: 'noopener noreferrer' } : null,
    note: 'Somente a frente externa. Nenhuma segunda partida é simulada aqui.'
  };
}

function append(doc, parent, tag, className, value) {
  const node = doc.createElement(tag);
  if (className) node.className = className;
  if (value !== undefined && value !== null) node.textContent = String(value);
  if (parent && typeof parent.appendChild === 'function') parent.appendChild(node);
  return node;
}

function appendLink(doc, parent, className, link) {
  const anchor = append(doc, parent, 'a', className, link.label);
  anchor.setAttribute('href', link.href);
  anchor.setAttribute('target', link.target || '_blank');
  anchor.setAttribute('rel', link.rel || 'noopener noreferrer');
  return anchor;
}

// Renderização sem innerHTML e sem execução de script. Não cria canvas nem
// iframe: a frente externa nunca é falsamente apresentada como incorporada nesta página.
export function renderReplayHost(mount, view, { document: doc = globalThis.document } = {}) {
  if (!mount || !doc || typeof doc.createElement !== 'function') return null;
  if (typeof mount.replaceChildren === 'function') mount.replaceChildren();
  else if ('innerHTML' in mount) mount.innerHTML = '';

  const wrapper = append(doc, mount, 'section', `replay-host replay-host--${view.status}`);
  wrapper.setAttribute('data-contract', view.contract);
  wrapper.setAttribute('data-status', view.status);
  wrapper.setAttribute('data-integrated', String(Boolean(view.integrated)));
  append(doc, wrapper, 'span', 'replay-host__badge', view.badge);
  append(doc, wrapper, 'h2', 'replay-host__title', view.title);
  append(doc, wrapper, 'p', 'replay-host__message', view.message);
  appendLink(doc, wrapper, 'replay-host__link', view.link);
  if (view.frontLink) appendLink(doc, wrapper, 'replay-host__link replay-host__link--front', view.frontLink);
  append(doc, wrapper, 'small', 'replay-host__note', view.note);
  return wrapper;
}

export async function mountReplayHost({
  mount = null,
  document: doc = globalThis.document,
  fetchImpl,
  baseUrl = doc?.baseURI || globalThis.location?.href || 'http://localhost/',
  prUrl = REPLAY_PR_URL,
  nonceContext
} = {}) {
  const probe = await probeReplayFront({ fetchImpl, baseUrl });
  const view = replayHostView(probe.status, {
    prUrl,
    frontUrl: probe.status === HOST_STATUS.AVAILABLE ? probe.url : '',
    nonceContext
  });
  if (mount) renderReplayHost(mount, view, { document: doc });
  return { ...view, probe };
}

// Adapta uma ação da frente para as estações existentes. A única implementação
// de GC/áudio/streaming é operation-stations.js: aqui apenas despachamos os
// comandos devolvidos pelo contrato, na ordem, sem reimplementar nenhum estado.
export function applyReplayAction(session, action, payload = {}, options = {}) {
  const nonce = options.nonce || sessionNonce(options.nonceContext || {});
  const command = toStationCommand(action, payload, { nonce });
  if (!command) {
    return { ok: false, action, reason: 'ação sem comando equivalente nas estações', results: [] };
  }
  const dispatch = options.dispatch || dispatchStationEvent;
  if (!session || typeof dispatch !== 'function') {
    return { ok: false, action, reason: 'sessão de estação ausente', command, results: [] };
  }
  const steps = [command, ...(Array.isArray(command.then) ? command.then : [])];
  const results = [];
  for (const step of steps) results.push(dispatch(session, step));
  return {
    ok: results.length > 0 && results.every((result) => result && result.ok !== false),
    action,
    nonce,
    command,
    results
  };
}
