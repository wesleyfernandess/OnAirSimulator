// Layout puro da bancada: zonas, snap, organização e métricas de acabamento.
// Sem DOM, sem estado global e sem efeitos: recebe equipamentos/catálogo e devolve valores novos.
// A UI usa estas funções para organizar, encaixar no grid, filtrar cabos e mostrar o selo "Acabamento".
// Nada aqui altera ids, portas, cabos ou a avaliação da fase.

// Medidas do card na bancada (espelham #board/.dev em index.html).
export const CARD_W = 210;
export const CARD_H = 160;
const PAD = 24;
const GAP = 24;
const ROW_GAP = 16;
const ZONES = ['palco', 'regie', 'saida'];

const num = (value, fallback = 0) => {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
};
const positive = (value, fallback) => {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? n : fallback;
};
const normalize = (value) => String(value ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

// Altura aproximada do card, igual ao estH() da bancada: cabeçalho + duas colunas de portas.
// A tela de sinal (monitor/TV) ganha uma linha extra. Aceita d.h quando a UI mediu o card de verdade.
export function deviceHeight(equipment, device) {
  const measured = Number(device?.h);
  if (Number.isFinite(measured) && measured > 0) return Math.max(110, Math.min(360, measured));
  const ports = Array.isArray(equipment?.ports) ? equipment.ports : [];
  const screen = (equipment?.roles || []).some((r) => ['monitor', 'screen', 'return-tv'].includes(r));
  const ins = ports.filter((p) => p.dir === 'in').length;
  const outs = ports.filter((p) => p.dir === 'out').length;
  return Math.max(110, Math.min(360, 66 + (screen ? 24 : 0) + Math.max(1, ins, outs) * 34));
}

// Papel físico do equipamento no tabuleiro.
// palco: câmeras, microfones e quem gera conteúdo no palco (slides, teleprompter).
// regie: corte, captura, computadores, conversores e áudio de operação.
// saida: monitores, TVs, telas, PA, retorno e o ponto de internet.
// infra: energia, rede, iluminação de controle e suporte/equipe.
const starts = (roles, prefix) => roles.some((r) => r === prefix || r.startsWith(prefix + '-'));
export function zoneOf(equipment) {
  if (!equipment || typeof equipment !== 'object') return 'regie';
  const roles = Array.isArray(equipment.roles) ? equipment.roles : [];
  const cat = normalize(equipment.cat);
  const has = (role) => roles.includes(role);
  const any = (...names) => names.some(has);

  // Suporte, energia e o local físico (tomada/palco) ficam na infraestrutura.
  if (cat === 'energia' || cat === 'suporte e equipe') return 'infra';
  if (cat === 'local') {
    if (any('internet', 'monitor', 'screen', 'return-tv', 'pa-feed')) return 'saida';
    return 'infra';
  }

  // Pontas do fluxo: o que o público vê ou de onde o sinal sai para a live.
  if (any('internet', 'monitor', 'return-tv', 'screen', 'pa-speaker', 'pa-amp', 'pa-feed',
    'stage-monitor', 'iem-tx', 'ifb-tx', 'decoder')) return 'saida';

  // Quem está no palco captando ou apresentando.
  if (starts(roles, 'camera') || starts(roles, 'mic') || any('slides', 'prompter')) return 'palco';

  // Rede é infra, mas encoder/decoder/conversor processam sinal e ficam na house mix.
  if (cat === 'rede') return any('encoder', 'decoder', 'converter') ? 'regie' : 'infra';

  // Iluminação: o controle é infra; as luminárias ficam no palco.
  if (cat === 'iluminacao') return has('lighting-controller') ? 'infra' : 'palco';

  // Áudio de operação (mesas, interfaces, retornos) fica na house mix.
  if (cat === 'audio') return 'regie';

  // Processamento de vídeo e computadores.
  if (any('mixer', 'capture', 'audio-mixer', 'playback', 'graphics', 'replay', 'recorder',
    'encoder', 'converter', 'distributor')) return 'regie';
  if (cat === 'computadores') return 'regie';

  return 'regie';
}

// Arredonda uma posição para a grade. Valores inválidos viram 0; grid inválido vira 1.
export function snapPosition(x, y, grid = 20) {
  const g = positive(grid, 1);
  const snap = (value) => {
    const n = Number(value);
    if (!Number.isFinite(n)) return 0;
    const r = Math.round(n / g) * g;
    return Object.is(r, -0) ? 0 : r;
  };
  return { x: snap(x), y: snap(y) };
}

// Distribui os equipamentos em três colunas de zona (palco à esquerda, house mix no centro, saída à direita).
// Devolve novos objetos com x/y ajustados; todos os outros campos são preservados.
// A ordem original é mantida e o resultado é determinístico para a mesma entrada.
export function organizeLayout(devices, catalog, { width = 2200, height = 1500 } = {}) {
  const list = Array.isArray(devices) ? devices : [];
  const w = Math.max(CARD_W + PAD * 2, positive(width, 2200));
  const h = Math.max(CARD_H + PAD * 2, positive(height, 1500));
  const inner = w - PAD * 2;
  const zoneW = Math.max(CARD_W, (inner - GAP * 2) / 3);
  const cols = Math.max(1, Math.floor((zoneW + GAP) / (CARD_W + GAP)));
  const cursor = new Map(ZONES.map((zone) => [zone, { col: 0, y: PAD }]));
  const positions = new Map();

  for (const device of list) {
    const definition = catalog?.[device?.type];
    const zone = zoneOf(definition || device);
    // Infraestrutura (energia, rede e suporte) ocupa o centro com a house mix: são as mesmas mesas de operação.
    const slot = zone === 'infra' ? 'regie' : zone;
    const state = cursor.get(slot) || cursor.get('regie');
    const cardH = deviceHeight(definition, device);
    const maxY = Math.max(PAD, h - PAD - cardH);

    // Se a coluna da zona encheu, usa a próxima coluna da mesma zona.
    if (state.y > maxY && state.col < cols - 1) { state.col += 1; state.y = PAD; }
    const zoneIndex = ZONES.indexOf(slot);
    const baseX = PAD + zoneIndex * (zoneW + GAP);
    const x = Math.max(PAD, Math.min(w - PAD - CARD_W, baseX + state.col * (CARD_W + GAP)));
    const y = Math.max(PAD, Math.min(maxY, state.y));
    positions.set(device, { x: Math.round(x), y: Math.round(y) });
    state.y = y + cardH + ROW_GAP;
    // Depois de encher esta coluna, a próxima já começa no topo.
    if (state.y > maxY && state.col < cols - 1) { state.col += 1; state.y = PAD; }
  }

  return list.map((device) => ({ ...device, ...positions.get(device) }));
}

// Pontos de uma rota ortogonal em L (duas curvas) para desenhar cabo sem DOM.
// Devolve a polilinha completa, incluindo as pontas. Segmentos sempre horizontais/verticais.
export function bendPoints(x1, y1, x2, y2) {
  const a = { x: num(x1), y: num(y1) };
  const b = { x: num(x2), y: num(y2) };
  if (a.x === b.x || a.y === b.y) return [a, b];
  const midX = (a.x + b.x) / 2;
  return [a, { x: midX, y: a.y }, { x: midX, y: b.y }, b];
}

/* ---------- dobras ajustáveis e chicote (#23) ---------- */
// Tudo aqui é puro: recebe cabos, devolve cópias novas e nunca mexe em ids, portas ou conexões.
// `bend` pode ser { x, y } (uma dobra) ou { points: [{x,y}, …] } (várias); o roteador usa a mesma lista.

const coord = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};

// Pontos válidos da dobra de um cabo, na ordem em que o cabo deve atravessá-los.
export function cableBendPoints(cable) {
  const bend = cable?.bend;
  if (!bend || typeof bend !== 'object') return [];
  const raw = Array.isArray(bend.points) ? bend.points : [bend];
  const pts = [];
  for (const p of raw) {
    const x = coord(p?.x), y = coord(p?.y);
    if (x !== null && y !== null) pts.push({ x, y });
  }
  return pts;
}

const withBend = (cable, bend) => {
  const next = { ...cable };
  if (bend == null) delete next.bend;
  else next.bend = bend;
  return next;
};

// Cria (ou reposiciona) a primeira dobra. Pontos extras de uma dobra múltipla são preservados.
export function addBend(cable, x, y) {
  if (!cable || typeof cable !== 'object') return cable;
  const px = coord(x), py = coord(y);
  if (px === null || py === null) return { ...cable };
  const pts = cableBendPoints(cable);
  if (pts.length > 1 && Array.isArray(cable.bend.points)) {
    return withBend(cable, { points: [{ x: px, y: py }, ...pts.slice(1)] });
  }
  return withBend(cable, { x: px, y: py });
}

// Move a dobra principal; se o cabo ainda não tem dobra, cria uma no lugar pedido.
export function moveBend(cable, x, y) {
  return addBend(cable, x, y);
}

// Remove apenas a dobra, mantendo todas as outras propriedades do cabo (incluindo id e portas).
export function clearBend(cable) {
  if (!cable || typeof cable !== 'object') return cable;
  if (!('bend' in cable)) return { ...cable };
  return withBend(cable, null);
}

// Deslocamento determinístico (poucos px) do enésimo cabo de um mesmo chicote: 0, +4, -4, +8, -8…
export function harnessOffset(index) {
  const i = Number(index);
  if (!Number.isFinite(i)) return 0;
  const k = Math.max(0, Math.floor(i));
  const step = Math.ceil(k / 2) * 4;
  return step === 0 ? 0 : (k % 2 === 0 ? -step : step);
}

// Cabos do mesmo fluxo: mesmo tipo e ponta em comum (paralelos) ou em sequência (encadeados).
// Aceita objetos cabo ou ids; nunca altera a lista recebida.
export function sameFlow(a, b, cables) {
  const list = Array.isArray(cables) ? cables : [];
  const find = (v) => {
    if (v == null) return null;
    if (typeof v !== 'object') return list.find((c) => c?.id === v) || null;
    return list.includes(v) ? v : (list.find((c) => c?.id === v.id) || null);
  };
  const A = find(a), B = find(b);
  if (!A || !B || A === B) return false;
  if (normalize(A.type) !== normalize(B.type)) return false;
  const aFrom = A.from?.uid, aTo = A.to?.uid, bFrom = B.from?.uid, bTo = B.to?.uid;
  return (aFrom != null && (aFrom === bFrom || aFrom === bTo))
    || (aTo != null && (aTo === bFrom || aTo === bTo));
}

// Famílias visuais do filtro de cabos. Um mesmo cabo pode aparecer em mais de uma família
// quando o padrão carrega mais de um tipo de sinal (NDI/Dante são vídeo/áudio por rede).
const FAMILIES = {
  video: new Set(['sdi', 'hdmi', 'fiber', 'ndi', 'thunderbolt', 'usbc', 'pcie']),
  audio: new Set(['xlr', 'fone', 'p10', 'speakon', 'dante', 'rf', 'usb']),
  rede: new Set(['rj45', 'poe', 'ndi', 'dante']),
  energia: new Set(['ac', 'pilha'])
};
export function filterCables(cables, family) {
  const list = Array.isArray(cables) ? cables : [];
  const key = normalize(family);
  if (key === 'all' || key === 'todos' || key === '') return list.slice();
  const types = FAMILIES[key];
  if (!types) return [];
  return list.filter((cable) => types.has(normalize(cable?.type)));
}

/* ---------- Acabamento (informativo, não entra nas estrelas) ---------- */

const centerOf = (device) => ({
  x: num(device?.x) + (positive(device?.w, CARD_W)) / 2,
  y: num(device?.y) + (positive(device?.h, CARD_H)) / 2
});

const isHorizontal = (a, b) => Math.abs(a.y - b.y) < 1e-9;
const between = (value, a, b) => value > Math.min(a, b) + 1e-9 && value < Math.max(a, b) - 1e-9;

// Aproximação: conta um cruzamento quando o segmento horizontal de um cabo cruza o vertical de outro.
// Cabos que dividem o mesmo equipamento não contam. Sobreposições colineares também ficam de fora.
function segmentsCross(a, b, c, d) {
  const abH = isHorizontal(a, b), cdH = isHorizontal(c, d);
  if (abH === cdH) return false;
  const h = abH ? [a, b] : [c, d];
  const v = abH ? [c, d] : [a, b];
  return between(v[0].x, h[0].x, h[1].x) && between(h[0].y, v[0].y, v[1].y);
}

// Comprimento total aproximado e cruzamentos do desenho dos cabos.
// Cabos com ponta ausente são ignorados. Sempre devolve números finitos.
export function layoutStats(devices, cables) {
  const list = Array.isArray(devices) ? devices : [];
  const byUid = new Map(list.map((d) => [d?.uid, d]));
  const paths = [];
  let total = 0;

  for (const cable of Array.isArray(cables) ? cables : []) {
    const from = byUid.get(cable?.from?.uid), to = byUid.get(cable?.to?.uid);
    if (!from || !to || from === to) continue;
    const a = centerOf(from), b = centerOf(to);
    const points = bendPoints(a.x, a.y, b.x, b.y);
    for (let i = 1; i < points.length; i++) {
      total += Math.abs(points[i].x - points[i - 1].x) + Math.abs(points[i].y - points[i - 1].y);
    }
    paths.push({ cable, points, from: from.uid, to: to.uid });
  }

  let intersections = 0;
  for (let i = 0; i < paths.length; i++) {
    for (let j = i + 1; j < paths.length; j++) {
      const A = paths[i], B = paths[j];
      if (A.from === B.from || A.from === B.to || A.to === B.from || A.to === B.to) continue;
      let hit = false;
      for (let a = 1; a < A.points.length && !hit; a++) {
        for (let b = 1; b < B.points.length && !hit; b++) {
          hit = segmentsCross(A.points[a - 1], A.points[a], B.points[b - 1], B.points[b]);
        }
      }
      if (hit) intersections += 1;
    }
  }

  return {
    length: Number.isFinite(total) ? Math.round(total) : 0,
    intersections,
    cables: paths.length
  };
}
