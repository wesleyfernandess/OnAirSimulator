// Manifesto canônico de assets 3D e validador de segurança (Laboratório 3D).
// Garante proveniência, licença verificada, limites de complexidade e bloqueio
// de URLs arbitrárias ou execução de código em cenas/modelos importados.
//
// Contrato: onair.assets3d.manifest/1

export const ASSETS3D_MANIFEST_CONTRACT = 'onair.assets3d.manifest/1';

export const ALLOWED_LICENSES = Object.freeze([
  'proprietary-repo-original',
  'CC0-1.0',
  'MIT',
  'Apache-2.0',
  'BSD-3-Clause'
]);

export const DEFAULT_SECURITY_LIMITS = Object.freeze({
  maxBytes: 2 * 1024 * 1024, // 2 MiB por modelo/cena
  maxVertices: 65535,
  maxTriangles: 50000,
  maxTextureSize: 2048,
  maxTextures: 16
});

const asset = (id, scope, dimensoes, materiais, lod, orientacao = '+Z-traseira/-Z-frente', pivo = 'base-center') =>
  Object.freeze({
    id,
    scope,
    origem: 'procedural-original',
    licenca: 'proprietary-repo-original',
    dimensoes: Object.freeze(dimensoes),
    pivo,
    orientacao,
    materiais: Object.freeze(materiais),
    lod: Object.freeze(lod)
  });

export const ASSETS3D_MANIFEST = Object.freeze([
  // Estúdio de Podcast
  asset('studio:camera-fixa', 'studio', { w: 0.24, d: 0.34, h: 0.22 }, ['darkMetal', 'lensGlass', 'ledRed'], { high: 620, medium: 320, low: 96 }),
  asset('studio:tripod', 'studio', { w: 0.62, d: 0.62, h: 1.42 }, ['darkMetal', 'rubber', 'metal'], { high: 340, medium: 180, low: 64 }),
  asset('studio:mic-dinamico', 'studio', { w: 0.08, d: 0.18, h: 0.08 }, ['darkMetal', 'metal', 'foam'], { high: 280, medium: 140, low: 48 }),
  asset('studio:mic-boom', 'studio', { w: 0.56, d: 0.08, h: 0.44 }, ['black', 'metal'], { high: 220, medium: 120, low: 40 }),
  asset('studio:mesa-podcast', 'studio', { w: 2.20, d: 0.96, h: 0.76 }, ['wood', 'darkMetal'], { high: 240, medium: 120, low: 48 }),
  asset('studio:cadeira', 'studio', { w: 0.58, d: 0.56, h: 0.94 }, ['fabric', 'darkMetal', 'rubber'], { high: 420, medium: 220, low: 72 }),
  asset('studio:switcher', 'studio', { w: 0.40, d: 0.26, h: 0.10 }, ['darkMetal', 'ledGreen', 'ledAmber', 'brass'], { high: 480, medium: 240, low: 64 }),
  asset('studio:mixer-8ch', 'studio', { w: 0.56, d: 0.34, h: 0.11 }, ['darkMetal', 'fabricLight', 'brass', 'screenOn'], { high: 720, medium: 360, low: 96 }),
  asset('studio:monitor-24', 'studio', { w: 0.54, d: 0.06, h: 0.34 }, ['black', 'screenOn', 'darkMetal'], { high: 180, medium: 96, low: 36 }),
  asset('studio:pc-torre', 'studio', { w: 0.22, d: 0.48, h: 0.46 }, ['darkMetal', 'black', 'ledGreen'], { high: 980, medium: 320, low: 64 }),
  asset('studio:rack-12u', 'studio', { w: 0.55, d: 0.52, h: 0.62 }, ['darkMetal', 'black', 'metal', 'ledGreen'], { high: 1120, medium: 420, low: 96 }),
  asset('studio:regua-energia', 'studio', { w: 0.42, d: 0.07, h: 0.05 }, ['black', 'fabricLight', 'ledRed'], { high: 240, medium: 120, low: 36 }),
  asset('studio:painel-led-60w', 'studio', { w: 0.60, d: 0.08, h: 0.60 }, ['darkMetal', 'diffuser', 'metal'], { high: 210, medium: 110, low: 36 }),
  asset('studio:roteador', 'studio', { w: 0.22, d: 0.16, h: 0.06 }, ['black', 'darkMetal', 'ledGreen'], { high: 190, medium: 100, low: 36 }),
  asset('studio:tomada-parede', 'studio', { w: 0.16, d: 0.05, h: 0.12 }, ['fabricLight', 'black'], { high: 72, medium: 48, low: 24 }),
  asset('studio:sala-acustica', 'studio', { w: 6.20, d: 5.20, h: 2.85 }, ['woodFloor', 'wall', 'acoustic', 'wood'], { high: 1600, medium: 900, low: 320 }),
  // Estádio 3D
  asset('stadium:campo-arquibancadas', 'stadium', { w: 136, d: 96, h: 25 }, ['grassA', 'grassB', 'line', 'stand', 'roof', 'lamp'], { high: 2800, medium: 1500, low: 600 }, '+X-comprimento/-Z-largura'),
  asset('stadium:jogador-articulado', 'stadium', { w: 0.48, d: 0.38, h: 1.80 }, ['kit', 'kitDark', 'skin', 'sock', 'boot'], { high: 240, medium: 140, low: 48 }, '+X-frente'),
  asset('stadium:bola-oficial', 'stadium', { w: 0.22, d: 0.22, h: 0.22 }, ['ball', 'ballPatch'], { high: 120, medium: 64, low: 24 }, 'isotropic', 'center')
]);

const FORBIDDEN_PROTOCOLS = /^(javascript|vbscript|data|file|ftp):/i;
const EXTERNAL_ORIGIN = /^(https?:)?\/\//i;
const FORBIDDEN_KEYS = new Set(['script', 'scripts', 'code', 'eval', 'onload', 'onerror', 'onclick', 'function', '__proto__', 'constructor', 'prototype']);

/**
 * Sanitiza URLs de assets/texturas: bloqueia `javascript:`, `data:`, URLs
 * externas arbitrárias e travessia de diretório (`..`). Aceita apenas caminhos
 * relativos locais sob o mesmo origin (CSP `script-src 'self'`).
 */
export function sanitizeAssetUrl(url) {
  if (typeof url !== 'string') return { ok: false, reason: 'url-nao-string', value: null };
  const trimmed = url.trim();
  if (!trimmed) return { ok: false, reason: 'url-vazia', value: null };
  if (/[\u0000-\u001f\u007f]/.test(trimmed)) return { ok: false, reason: 'url-caracteres-controle', value: null };
  if (FORBIDDEN_PROTOCOLS.test(trimmed)) return { ok: false, reason: 'protocolo-bloqueado', value: null };
  if (EXTERNAL_ORIGIN.test(trimmed)) return { ok: false, reason: 'url-externa-bloqueada', value: null };
  if (trimmed.includes('..')) return { ok: false, reason: 'path-traversal-bloqueado', value: null };
  return { ok: true, reason: null, value: trimmed };
}

function scanUnsafePayload(node, path = '', depth = 0, hits = []) {
  if (depth > 16 || node == null) return hits;
  if (typeof node === 'function') {
    hits.push(`funcao-executavel:${path || 'root'}`);
    return hits;
  }
  if (typeof node === 'string') {
    if (FORBIDDEN_PROTOCOLS.test(node.trim())) hits.push(`protocolo-proibido:${path}`);
    return hits;
  }
  if (Array.isArray(node)) {
    for (let i = 0; i < node.length; i += 1) scanUnsafePayload(node[i], `${path}[${i}]`, depth + 1, hits);
    return hits;
  }
  if (typeof node === 'object') {
    for (const key of Object.keys(node)) {
      if (FORBIDDEN_KEYS.has(key.toLowerCase())) hits.push(`chave-proibida:${path ? `${path}.` : ''}${key}`);
      scanUnsafePayload(node[key], path ? `${path}.${key}` : key, depth + 1, hits);
    }
  }
  return hits;
}

/**
 * Valida metadados, licença, URLs, ausência de código executável e limites de
 * complexidade de um modelo/cena 3D antes de carregar no renderizador.
 */
export function validateSceneAsset(entry, limits = DEFAULT_SECURITY_LIMITS) {
  const errors = [];
  const warnings = [];
  if (!entry || typeof entry !== 'object') {
    return { ok: false, errors: ['asset-invalido'], warnings };
  }
  const lim = { ...DEFAULT_SECURITY_LIMITS, ...(limits || {}) };
  if (!entry.id || typeof entry.id !== 'string') errors.push('id-ausente');
  if (!entry.licenca || !ALLOWED_LICENSES.includes(entry.licenca)) {
    errors.push(`licenca-nao-verificada:${entry.licenca || 'vazia'}`);
  }
  if (entry.url != null) {
    const check = sanitizeAssetUrl(entry.url);
    if (!check.ok) errors.push(`url:${check.reason}`);
  }
  if (Number.isFinite(entry.bytes) && entry.bytes > lim.maxBytes) {
    errors.push(`tamanho-excedido:${entry.bytes}>${lim.maxBytes}`);
  }
  if (Number.isFinite(entry.vertices) && entry.vertices > lim.maxVertices) {
    errors.push(`vertices-excedidos:${entry.vertices}>${lim.maxVertices}`);
  }
  if (Number.isFinite(entry.triangles) && entry.triangles > lim.maxTriangles) {
    errors.push(`triangulos-excedidos:${entry.triangles}>${lim.maxTriangles}`);
  }
  if (Array.isArray(entry.textures)) {
    if (entry.textures.length > lim.maxTextures) {
      errors.push(`texturas-excedidas:${entry.textures.length}>${lim.maxTextures}`);
    }
    for (const tex of entry.textures) {
      if (tex?.url != null) {
        const check = sanitizeAssetUrl(tex.url);
        if (!check.ok) errors.push(`textura-url:${check.reason}`);
      }
      const maxDim = Math.max(Number(tex?.width || 0), Number(tex?.height || 0));
      if (maxDim > lim.maxTextureSize) {
        errors.push(`textura-dimensao-excedida:${maxDim}>${lim.maxTextureSize}`);
      }
    }
  }
  const unsafe = scanUnsafePayload(entry);
  for (const hit of unsafe) errors.push(hit);
  if (!entry.lod || typeof entry.lod !== 'object') warnings.push('lod-nao-declarado');
  return { ok: errors.length === 0, errors, warnings };
}
