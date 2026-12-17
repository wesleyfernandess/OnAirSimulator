// Escolha do cabo sob o ponteiro quando os traços se cruzam. Módulo puro: recebe
// os paths (getTotalLength/getPointAtLength/getScreenCTM) e o ponto do evento.
const SAMPLES = 32, REFINE = 16;

// Converte o ponto do ponteiro (clientX/clientY) para o espaço do path. O
// getScreenCTM já inclui rolagem, zoom do navegador e transformações do SVG.
export function toPathSpace(path, x, y, rect) {
  const ctm = typeof path.getScreenCTM === 'function' ? path.getScreenCTM() : null;
  const inv = ctm && typeof ctm.inverse === 'function' ? ctm.inverse() : null;
  if (inv) return { x: inv.a * x + inv.c * y + inv.e, y: inv.b * x + inv.d * y + inv.f };
  return { x: x - (rect?.left || 0), y: y - (rect?.top || 0) };
}

// Distância aproximada do ponto ao traço: amostragem grossa e depois refino no
// trecho vencedor, para custar pouco mesmo com muitos cabos.
export function distanceToPath(path, pt, samples = SAMPLES, refine = REFINE) {
  if (!path || typeof path.getPointAtLength !== 'function') return Infinity;
  const len = typeof path.getTotalLength === 'function' ? path.getTotalLength() : 0;
  if (!(len > 0)) return Infinity;
  let best = Infinity, at = 0;
  for (let i = 0; i <= samples; i++) {
    const p = path.getPointAtLength((len * i) / samples);
    const d = Math.hypot(p.x - pt.x, p.y - pt.y);
    if (d < best) { best = d; at = i; }
  }
  const a = (Math.max(0, at - 1) * len) / samples, b = (Math.min(samples, at + 1) * len) / samples;
  for (let i = 1; i < refine; i++) {
    const p = path.getPointAtLength(a + ((b - a) * i) / refine);
    best = Math.min(best, Math.hypot(p.x - pt.x, p.y - pt.y));
  }
  return best;
}

// Cabo mais próximo do ponteiro. Empate fica com o último desenhado (fica por
// cima no SVG), igual ao clique direto. maxDist limita o alcance do desempate.
export function nearestPath(paths, x, y, rect, maxDist = Infinity) {
  let best = null, bestD = Infinity;
  for (const path of paths || []) {
    const d = distanceToPath(path, toPathSpace(path, x, y, rect));
    if (d <= bestD) { bestD = d; best = path; }
  }
  return bestD <= maxDist ? best : null;
}
