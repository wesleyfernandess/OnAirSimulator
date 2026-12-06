// Gerado por tools/homologacao/build-edge-engine.mjs. NÃO edite à mão.
// Ponto único de entrada do motor oficial embarcado nas Edge Functions.
// Os módulos abaixo são cópias byte a byte de src/ (ver manifest.json).

export const BUNDLE_VERSION = "1.0.0";
export const BUNDLE_SHA256 = "fc64e3b0c7fd36fc270b5d1782682a61c4f3b537b2c320986282167f8e07f194";
export const CATALOG_SHA256 = "0631823954c592bacd12236693ee73afdc778884a5958cddf128ee5ff235db3e";
export const PHASES_SHA256 = "587be96a2543332bf3b62c2be155c8803e143581ffd51e509a5acd9e0b22f193";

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
