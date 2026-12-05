// Autenticação por e-mail (OTP) com fallback visitante.
//
// Contrato público (todas as funções aceitam { client? } para testes):
// - sendOtp(email, opts?):
//     { ok, mode: 'cloud'|'visitor', error? }
// - verifyOtp(email, token, opts?):
//     { ok, mode, session, user, error? }
// - getSession(opts?):
//     { mode, session, user, error? }
// - signOut(opts?):
//     { ok, mode, error? }
// - onAuthChange(cb, opts?): devolve unsubscribe. cb(session, event).
//
// Dependência externa: Supabase Auth configurado no projeto (e-mail OTP habilitado)
// e cliente vindo de client.js. Sem configuração, todas as funções são seguras:
// devolvem mode 'visitor' e nenhuma chamada de rede é feita.

import { getClient, isConfigured } from './client.js';

const errorMessage = (error) => {
  if (!error) return null;
  return error.message || String(error);
};

async function resolveClient(opts = {}) {
  if (opts.client) return opts.client;
  try {
    return await getClient(opts);
  } catch (error) {
    return { __error: errorMessage(error) };
  }
}

const visitorResult = (extra = {}) => ({
  ok: false,
  mode: 'visitor',
  error: 'not-configured',
  ...extra
});

function modeOf(opts) {
  return isConfigured(opts.config) || opts.client ? 'cloud' : 'visitor';
}

export async function sendOtp(email, opts = {}) {
  const mode = modeOf(opts);
  if (!email || typeof email !== 'string') {
    return { ok: false, mode, error: 'email-required' };
  }

  const client = await resolveClient(opts);
  if (!client) return visitorResult();
  if (client.__error) return { ok: false, mode, error: client.__error };

  try {
    const { error } = await client.auth.signInWithOtp({
      email: email.trim(),
      options: { shouldCreateUser: true }
    });
    if (error) return { ok: false, mode: 'cloud', error: errorMessage(error) };
    return { ok: true, mode: 'cloud', error: null };
  } catch (error) {
    return { ok: false, mode: 'cloud', error: errorMessage(error) };
  }
}

export async function verifyOtp(email, token, opts = {}) {
  const mode = modeOf(opts);
  if (!email || !token) {
    return { ok: false, mode, session: null, user: null, error: 'email-token-required' };
  }

  const client = await resolveClient(opts);
  if (!client) return visitorResult({ session: null, user: null });
  if (client.__error) {
    return { ok: false, mode, session: null, user: null, error: client.__error };
  }

  try {
    const { data, error } = await client.auth.verifyOtp({
      email: String(email).trim(),
      token: String(token).trim(),
      type: opts.type || 'email'
    });
    if (error) {
      return { ok: false, mode: 'cloud', session: null, user: null, error: errorMessage(error) };
    }
    return {
      ok: true,
      mode: 'cloud',
      session: data?.session ?? null,
      user: data?.user ?? null,
      error: null
    };
  } catch (error) {
    return { ok: false, mode: 'cloud', session: null, user: null, error: errorMessage(error) };
  }
}

export async function getSession(opts = {}) {
  const mode = modeOf(opts);
  const client = await resolveClient(opts);
  if (!client) return { mode: 'visitor', session: null, user: null, error: 'not-configured' };
  if (client.__error) return { mode, session: null, user: null, error: client.__error };

  try {
    const { data, error } = await client.auth.getSession();
    if (error) return { mode: 'cloud', session: null, user: null, error: errorMessage(error) };
    return {
      mode: 'cloud',
      session: data?.session ?? null,
      user: data?.session?.user ?? data?.user ?? null,
      error: null
    };
  } catch (error) {
    return { mode: 'cloud', session: null, user: null, error: errorMessage(error) };
  }
}

export async function signOut(opts = {}) {
  const client = await resolveClient(opts);
  if (!client) return { ok: true, mode: 'visitor', error: null };
  if (client.__error) return { ok: false, mode: 'cloud', error: client.__error };

  try {
    const { error } = await client.auth.signOut();
    if (error) return { ok: false, mode: 'cloud', error: errorMessage(error) };
    return { ok: true, mode: 'cloud', error: null };
  } catch (error) {
    return { ok: false, mode: 'cloud', error: errorMessage(error) };
  }
}

export function onAuthChange(callback, opts = {}) {
  if (typeof callback !== 'function') return () => {};

  const subscribe = (client) => {
    if (!client?.auth?.onAuthStateChange) return () => {};
    try {
      const { data } = client.auth.onAuthStateChange((event, session) => {
        callback(session ?? null, event);
      });
      return () => data?.subscription?.unsubscribe?.();
    } catch {
      return () => {};
    }
  };

  // Cliente injetado: assinatura imediata, sem esperar rede.
  if (opts.client) return subscribe(opts.client);

  let active = true;
  let unsubscribe = () => {};
  (async () => {
    try {
      const client = await getClient(opts);
      if (!active || !client) return;
      unsubscribe = subscribe(client);
    } catch {
      // Sem SDK/configuração: modo visitante não tem evento de auth.
    }
  })();

  return () => {
    active = false;
    unsubscribe();
  };
}
