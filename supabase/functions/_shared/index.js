// Gerado por tools/homologacao/build-edge-engine.mjs. NÃO edite à mão.
// Ponto único de entrada do motor oficial embarcado nas Edge Functions.
// Os módulos abaixo são cópias byte a byte de src/ (ver manifest.json).

export const BUNDLE_VERSION = "1.0.0";
export const BUNDLE_SHA256 = "66902f29510c739b2809dffbde097666afa513c58b98140ae2d311bd0a75d6fc";
export const CATALOG_SHA256 = "8527f4f3bdbbb8423225db8608ec854fc940db3f076a4913981b171f1779a1fe";
export const PHASES_SHA256 = "71591988315808291f8f7d9b129fb6fa5f6e199de539c78f35253ae353d37393";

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
