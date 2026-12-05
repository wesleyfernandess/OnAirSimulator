// P5 — Contrato do gateway local OPCIONAL.
// Este módulo NÃO abre servidor, porta, socket nem WebSocket. Ele descreve o
// contrato que um futuro gateway local deveria cumprir: bind loopback,
// autenticação por variável de ambiente, sessão por origem, comandos permitidos,
// logs com redação de segredos, reconexão limitada e permissões explícitas.
import { SESSION_BUS_PROTOCOL, SESSION_COMMANDS } from './session-bus.js';

export const GATEWAY_CONTRACT_VERSION = 'onair.integrations.gateway/1';
export const REDACTED = '[REDACTED]';
export const FORBIDDEN_KEY_PATTERN =
  /(service[_\- ]?role|password|passwd|secret|token|api[_\- ]?key|credential|authorization|cookie|private[_\- ]?key)/i;

const clampInt = (value, fallback, min, max) => {
  const n = Number(value);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, Math.round(n))) : fallback;
};

// Nenhum valor sensível entra em log, config serializada ou mensagem de comando.
export function redactSecrets(value, redacted = [], seen = new WeakSet()) {
  if (value && typeof value === 'object') {
    if (seen.has(value)) return { safe: {}, redacted };
    seen.add(value);
    if (Array.isArray(value)) {
      return { safe: value.map((item) => redactSecrets(item, redacted, seen).safe), redacted };
    }
    const safe = {};
    for (const [key, item] of Object.entries(value)) {
      if (FORBIDDEN_KEY_PATTERN.test(key)) {
        if (item !== undefined && item !== null && item !== '') redacted.push(key);
        safe[key] = REDACTED;
      } else {
        safe[key] = redactSecrets(item, redacted, seen).safe;
      }
    }
    return { safe, redacted };
  }
  return { safe: value, redacted };
}

export function isLoopbackHost(host) {
  const value = String(host || '').trim().toLowerCase();
  if (value === 'localhost' || value === '::1') return true;
  const match = /^127\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(value);
  return Boolean(match && match.slice(1).every((part) => Number(part) <= 255));
}

export const DEFAULT_PERMISSIONS = Object.freeze([
  'read:state', 'read:tally', 'write:command', 'write:heartbeat'
]);

// Contrato padrão: desligado, contract-only, loopback, sem chave embutida.
export function createGatewayContract(options = {}) {
  const input = options && typeof options === 'object' ? options : {};
  const bind = String(input.bind ?? '127.0.0.1');
  if (!isLoopbackHost(bind)) {
    throw new Error('Gateway local só pode escutar em loopback (127.0.0.0/8, localhost ou ::1)');
  }
  if (Object.prototype.hasOwnProperty.call(input, 'transport') && input.transport !== 'contract-only') {
    throw new Error('Somente o transporte contract-only está disponível neste pacote simulado');
  }
  const authInput = input.auth && typeof input.auth === 'object' ? input.auth : {};
  const authSanitized = redactSecrets(authInput);
  const auth = {
    mode: 'local-token',
    envVar: String(authInput.envVar || 'ONAIR_GATEWAY_TOKEN'),
    required: true,
    // Nunca guardamos o valor do token; apenas o nome da variável de ambiente.
    token: REDACTED,
    redactedKeys: [...new Set(authSanitized.redacted)]
  };
  const allowed = Array.isArray(input.commands?.allowed)
    ? input.commands.allowed.filter((item) => SESSION_COMMANDS.includes(item))
    : [...SESSION_COMMANDS];
  const permissions = Array.isArray(input.permissions)
    ? [...new Set(input.permissions.filter((item) => typeof item === 'string' && item))]
    : [...DEFAULT_PERMISSIONS];
  const contract = {
    version: GATEWAY_CONTRACT_VERSION,
    enabled: Boolean(input.enabled),
    bind,
    port: clampInt(input.port, 8787, 1024, 65535),
    transport: 'contract-only',
    serverStarted: false,
    auth,
    session: {
      protocol: SESSION_BUS_PROTOCOL,
      perSession: true,
      allowCrossOrigin: false,
      browserSourceInheritsContext: false
    },
    commands: {
      allowed: [...new Set(allowed)],
      denied: ['service_role', 'admin', 'bypass-auth'],
      requirePermission: true
    },
    permissions,
    logs: {
      enabled: input.logs?.enabled !== false,
      redact: input.logs?.redact !== false,
      retention: clampInt(input.logs?.retention, 500, 10, 10000)
    },
    reconnect: {
      enabled: input.reconnect?.enabled !== false,
      initialDelayMs: clampInt(input.reconnect?.initialDelayMs, 500, 100, 10000),
      maxDelayMs: clampInt(input.reconnect?.maxDelayMs, 5000, 500, 60000),
      maxAttempts: clampInt(input.reconnect?.maxAttempts, 5, 1, 20)
    }
  };
  return contract;
}

// Descritor público: seguro para logar ou exibir em tela.
export function describeGateway(contract) {
  const c = contract && typeof contract === 'object' ? contract : createGatewayContract();
  return {
    version: c.version,
    enabled: Boolean(c.enabled),
    bind: c.bind,
    port: c.port,
    transport: c.transport,
    serverStarted: false,
    auth: { mode: c.auth.mode, envVar: c.auth.envVar, required: c.auth.required, token: REDACTED },
    session: { ...c.session },
    commands: { allowed: [...c.commands.allowed], denied: [...c.commands.denied] },
    permissions: [...c.permissions],
    logs: { ...c.logs },
    reconnect: { ...c.reconnect }
  };
}

export function authorizeCommand(contract, command, grantedPermissions = []) {
  const c = contract && typeof contract === 'object' ? contract : createGatewayContract();
  if (!c.enabled) return { ok: false, reason: 'Gateway local desabilitado por padrão' };
  if (!command || typeof command.type !== 'string' || !command.type) {
    return { ok: false, reason: 'Comando inválido' };
  }
  if (!c.commands.allowed.includes(command.type)) {
    return { ok: false, reason: `Comando ${command.type} não está na lista permitida` };
  }
  if (c.commands.denied.includes(command.type)) {
    return { ok: false, reason: 'Comando negado pelo contrato' };
  }
  if (c.commands.requirePermission && !grantedPermissions.includes('write:command')) {
    return { ok: false, reason: 'Permissão write:command ausente' };
  }
  const sanitized = redactSecrets(command);
  if (sanitized.redacted.length) {
    return { ok: false, reason: 'Credenciais não são aceitas no payload de comando' };
  }
  return { ok: true, type: command.type, permission: 'write:command' };
}

export function redactLog(contract, entry) {
  const c = contract && typeof contract === 'object' ? contract : createGatewayContract();
  if (!c.logs.enabled) return null;
  const sanitized = redactSecrets(entry);
  if (!c.logs.redact) return sanitized.safe;
  return { ...sanitized.safe, redacted: [...new Set(sanitized.redacted)] };
}

// Reconexão exponencial e limitada: nunca vira loop infinito.
export function reconnectDelay(contract, attempt = 0) {
  const c = contract && typeof contract === 'object' ? contract : createGatewayContract();
  if (!c.reconnect.enabled) return null;
  const n = clampInt(attempt, 0, 0, 1000);
  if (n >= c.reconnect.maxAttempts) return null;
  return Math.min(c.reconnect.maxDelayMs, c.reconnect.initialDelayMs * (2 ** n));
}
