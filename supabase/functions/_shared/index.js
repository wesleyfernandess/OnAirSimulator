// Gerado por tools/homologacao/build-edge-engine.mjs. NÃO edite à mão.
// Ponto único de entrada do motor oficial embarcado nas Edge Functions.
// Os módulos abaixo são cópias byte a byte de src/ (ver manifest.json).

export const BUNDLE_VERSION = "1.0.0";
export const BUNDLE_SHA256 = "84deb5322170f86442b5af8fdad70e8b8a0f50901ce9426ff67ee9ba783e366e";
export const CATALOG_SHA256 = "6b587c7c76d0753ceff26af01bbd38487e0743e7eedf234b03e6d5751f111779";
export const PHASES_SHA256 = "9c6a7c2e90a5221979378621d1f68eb78ae7260ee2ffbc1d0e64d4033ce39b24";

export { PORTS } from './data/ports.js';
export { CATALOG } from './data/equipment.js';
export {
  ALL_PHASES,
  BRIEFINGS,
  DIFFICULTIES,
  DEFAULT_DIFFICULTY,
  recommendedDifficulty,
} from './data/briefings.js';
export { REFERENCES, ALTERNATIVES } from './data/solutions.js';
export {
  evaluate,
  bill,
  stars,
  findProblem,
  canConnect,
  applyDifficulty,
  computeActive,
  onAir,
  levelFor,
  applyResult,
} from './engine/graph.js';
