// Avisos do motor no idioma do jogador (sem DOM: os testes importam este módulo no Node).
// O motor (graph.js) escreve em pt e embute pedaços de dados também em pt: nome de equipamento, rótulo de porta,
// nome de cabo e rótulo de requisito. fromBase troca o molde (chaves eng.* de strings.js) e, para cada variável
// capturada, `dataVar` procura o pt num mapa reverso (pt → { pt, en, es }) e devolve o tx() no idioma pedido.
import { PORTS } from '../data/ports.js';
import { EQUIPMENT } from '../data/equipment.js';
import { BRIEFINGS, DIFFICULTIES } from '../data/briefings.js';
import { tx, fromBase, lang, BASE_LANG } from '../i18n/i18n.js';

const isText = (v) => v && typeof v === 'object' && typeof v[BASE_LANG] === 'string';
// Primeiro registro vence; requisitos da fase atual entram por cima (ver dataText).
const REV = new Map();
const put = (v) => { if (isText(v) && !REV.has(v[BASE_LANG])) REV.set(v[BASE_LANG], v); };
for (const b of BRIEFINGS) for (const r of b.requirements || []) put(r.label);
for (const e of EQUIPMENT) { put(e.name); for (const p of e.ports) put(p.label); }
for (const p of Object.values(PORTS)) { put(p.label); put(p.cable); }
for (const d of DIFFICULTIES) put(d.name);

// Texto de dado no idioma `code`: objeto { pt, en, es } via tx; string em pt (save antigo, aviso do motor) pelo mapa.
// `briefing` (opcional): os rótulos dos requisitos dela têm prioridade sobre os de outras fases com o mesmo pt.
export function dataText(v, code = lang(), briefing) {
  if (v == null) return '';
  if (typeof v === 'object') return tx(v, code);
  const s = String(v), own = briefing?.requirements?.find((r) => isText(r.label) && r.label[BASE_LANG] === s);
  const hit = own?.label || REV.get(s) || REV.get(s.trim());
  return hit ? tx(hit, code) : s;
}

// Aviso do motor (canConnect, missing, findProblem, detalhe do checklist) traduzido por inteiro.
export function engText(msg, code = lang(), briefing) {
  if (msg == null) return '';
  return fromBase(msg, 'eng.', code, (name, value, c) => dataText(value, c, briefing));
}
