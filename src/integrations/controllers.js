// P4 — Perfil universal de controladores (teclado, Stream Deck, MIDI, gamepad,
// jog/shuttle). Apenas mapeamento e simulação: nenhum dispositivo é lido.
// testHardware() existe como contrato explícito de recusa — não há driver real.

export const PROFILE_VERSION = 1;
export const MAX_BINDINGS = 128;
export const DEVICE_KINDS = Object.freeze(['keyboard', 'streamdeck', 'midi', 'gamepad', 'jog', 'shuttle']);
export const DEVICE_LABEL = Object.freeze({
  keyboard: 'Teclado', streamdeck: 'Stream Deck', midi: 'MIDI',
  gamepad: 'Gamepad', jog: 'Jog', shuttle: 'Shuttle'
});
export const UNIVERSAL_COMMANDS = Object.freeze([
  'cut', 'take', 'preview:set', 'preview:next', 'preview:previous',
  'replay:mark', 'replay:play', 'replay:return',
  'gc:in', 'gc:out', 'record:toggle', 'stream:toggle', 'audio:mute',
  'ptz:zoom-in', 'ptz:zoom-out', 'tally:sync', 'ping'
]);

const BINDING_KEYS = ['device', 'code', 'command', 'label'];

export function createProfile(name = 'Perfil universal') {
  return { version: PROFILE_VERSION, name: String(name).slice(0, 80), bindings: [] };
}

export function validateBinding(binding) {
  if (!binding || typeof binding !== 'object') return { ok: false, reason: 'Binding inválido' };
  if (!DEVICE_KINDS.includes(binding.device)) return { ok: false, reason: `Dispositivo ${binding.device} desconhecido` };
  if (typeof binding.code !== 'string' || !binding.code.trim() || binding.code.length > 80) {
    return { ok: false, reason: 'Código do controle deve ser uma string não vazia (máx. 80)' };
  }
  if (!UNIVERSAL_COMMANDS.includes(binding.command)) {
    return { ok: false, reason: `Comando ${binding.command} não existe no perfil universal` };
  }
  return { ok: true };
}

function normalize(binding) {
  const result = { device: binding.device, code: binding.code.trim(), command: binding.command };
  if (binding.label !== undefined) result.label = String(binding.label).slice(0, 80);
  return result;
}

// Conflito = mesma combinação dispositivo+código já ocupada por outro comando.
export function detectConflict(profile, candidate) {
  if (!profile || !Array.isArray(profile.bindings) || !candidate) return [];
  return profile.bindings.filter((binding) =>
    binding.device === candidate.device && binding.code === candidate.code);
}

export function mapCommand(profile, binding, options = {}) {
  if (!profile || !Array.isArray(profile.bindings)) {
    return { ok: false, reason: 'Perfil inválido' };
  }
  const valid = validateBinding(binding);
  if (!valid.ok) return { ok: false, reason: valid.reason };
  const conflicts = detectConflict(profile, binding);
  if (conflicts.length && !options.force) {
    return {
      ok: false,
      reason: `Conflito em ${binding.device}:${binding.code} (${conflicts.map((item) => item.command).join(', ')})`,
      conflicts: conflicts.map((item) => ({ ...item }))
    };
  }
  if (options.force) {
    profile.bindings = profile.bindings.filter((item) =>
      !(item.device === binding.device && item.code === binding.code));
  }
  if (profile.bindings.length >= MAX_BINDINGS) {
    return { ok: false, reason: `Limite de ${MAX_BINDINGS} mapeamentos atingido` };
  }
  const mapped = normalize(binding);
  profile.bindings.push(mapped);
  return { ok: true, binding: { ...mapped }, conflicts: [] };
}

export function exportProfile(profile) {
  if (!profile || profile.version !== PROFILE_VERSION || typeof profile.name !== 'string'
    || !Array.isArray(profile.bindings)) {
    throw new Error('Perfil inválido: não é possível exportar');
  }
  const sorted = [...profile.bindings].sort((a, b) =>
    a.device.localeCompare(b.device) || a.code.localeCompare(b.code));
  for (const binding of sorted) {
    if (!validateBinding(binding).ok) throw new Error('Perfil inválido: binding desconhecido');
  }
  const clean = sorted.map((binding) => {
    const result = {};
    for (const key of BINDING_KEYS) if (binding[key] !== undefined) result[key] = binding[key];
    return result;
  });
  return JSON.stringify({ version: PROFILE_VERSION, name: profile.name.slice(0, 80), bindings: clean }, null, 2);
}

export function importProfile(json) {
  let value = json;
  if (typeof json === 'string') {
    try { value = JSON.parse(json); } catch { return { ok: false, reason: 'JSON do perfil inválido' }; }
  }
  if (!value || typeof value !== 'object') return { ok: false, reason: 'Perfil inválido' };
  if (value.version !== PROFILE_VERSION) return { ok: false, reason: `Versão ${value.version} não suportada` };
  if (typeof value.name !== 'string' || !value.name.trim()) return { ok: false, reason: 'Nome do perfil obrigatório' };
  if (!Array.isArray(value.bindings) || value.bindings.length > MAX_BINDINGS) {
    return { ok: false, reason: 'Lista de mapeamentos inválida' };
  }
  const seen = new Set();
  const bindings = [];
  for (const binding of value.bindings) {
    const valid = validateBinding(binding);
    if (!valid.ok) return { ok: false, reason: valid.reason };
    const normalized = normalize(binding);
    const key = `${normalized.device}:${normalized.code}`;
    if (seen.has(key)) return { ok: false, reason: `Mapeamento duplicado: ${key}` };
    seen.add(key);
    bindings.push(normalized);
  }
  return { ok: true, profile: { version: PROFILE_VERSION, name: value.name.slice(0, 80), bindings } };
}

// Resolve um evento sintético (device+code) para o comando universal. Nunca
// consulta teclado, porta serial, HID, Bluetooth ou qualquer hardware real.
export function testSimulated(profile, event = {}) {
  const binding = Array.isArray(profile?.bindings)
    ? profile.bindings.find((item) => item.device === event.device && item.code === event.code)
    : null;
  if (!binding) {
    return {
      ok: false, source: 'simulated', hardwareTouched: false,
      reason: `Sem mapeamento para ${event.device}:${event.code}`
    };
  }
  return {
    ok: true, source: 'simulated', hardwareTouched: false,
    command: binding.command, binding: { ...binding }
  };
}

// Contrato explícito: hardware real NÃO está autorizado neste pacote. Mesmo com
// flags de autorização, não há transporte implementado — a recusa é auditável.
export function testHardware(profile, event = {}, options = {}) {
  return {
    ok: false,
    source: 'hardware',
    mode: 'unavailable',
    hardwareTouched: false,
    device: event.device || null,
    code: event.code || null,
    authorized: Boolean(options.authorized),
    reason: 'Hardware real não implementado nem autorizado neste pacote simulado; use testSimulated'
  };
}
