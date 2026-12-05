// Gerado por tools/homologacao/build-edge-engine.mjs. NÃO edite à mão.
// Ponto único de entrada do motor oficial embarcado nas Edge Functions.
// Os módulos abaixo são cópias byte a byte de src/ (ver manifest.json).

export const BUNDLE_VERSION = "1.0.0";
export const BUNDLE_SHA256 = "a33eae6e96fd1ec50b98d1b198bce9290ad11f15d0987ca241776659f0a52bcc";
export const CATALOG_SHA256 = "7ada0769b5d1fa9df82aec82c8d0a5b417b5962f2ab3de711ce8d73c7662b7d3";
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
