// Gerado por tools/homologacao/build-edge-engine.mjs. NÃO edite à mão.
// Ponto único de entrada do motor oficial embarcado nas Edge Functions.
// Os módulos abaixo são cópias byte a byte de src/ (ver manifest.json).

export const BUNDLE_VERSION = "1.0.0";
export const BUNDLE_SHA256 = "2b3d4926f27acb97c0c37e67abb9a04bee07d7282bbf451b2dd873d354ff11ca";
export const CATALOG_SHA256 = "8527f4f3bdbbb8423225db8608ec854fc940db3f076a4913981b171f1779a1fe";
export const PHASES_SHA256 = "74d9fba791df5fbe8a401906cf2f795c4b79879185248154215adfaa7702b25c";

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
