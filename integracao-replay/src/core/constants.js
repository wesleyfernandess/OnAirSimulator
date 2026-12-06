// [composição local reversível] origem: PR #33 / eddy/simulacao-replay @ debdcff
// arquivo de origem: simulador-replay/src/core/constants.js
// Autoria: Wesley Fernandes e colaboradores do OnAirSimulator.
// Licença: todos os direitos reservados (LICENSE do repositório). Uso restrito a homologação local.
// Árvore relativa preservada: imports relativos inalterados; lógica inalterada.
// Unidades: metros, segundos, milissegundos. Eixo X = comprimento do campo,
// eixo Y = largura, eixo Z = altura. Origens no centro do campo.

export const TICK_RATE = 30;
export const DT = 1 / TICK_RATE;
export const TICK_MS = 1000 / TICK_RATE;

export const FIELD = Object.freeze({
  length: 105,
  width: 68,
  goalWidth: 7.32,
  goalHeight: 2.44,
  centerRadius: 9.15,
  penaltyDepth: 16.5,
  penaltyWidth: 40.32,
  goalAreaDepth: 5.5,
  goalAreaWidth: 18.32,
  playerRadius: 0.45,
  controlRadius: 1.35,
  saveRadius: 3.1
});

export const PLAYERS_PER_TEAM = 11;
export const TEAMS = Object.freeze([
  { id: 'blue', name: 'Azul', dir: 1, color: '#39a9ff' },
  { id: 'orange', name: 'Laranja', dir: -1, color: '#ff8b3d' }
]);
export const ROLES = Object.freeze(['GK', 'DEF', 'MID', 'FWD']);

export const STATE_CODES = Object.freeze(['kickoff', 'playing', 'goal', 'foul', 'ended']);

// 22 jogadores * 6 floats (x,y,z,vx,vy,heading) + bola (8) + meta do jogo (7)
export const PLAYER_STRIDE = 6;
export const BALL_STRIDE = 8;
export const META_STRIDE = 7;
export const SNAPSHOT_STRIDE = PLAYERS_PER_TEAM * 2 * PLAYER_STRIDE + BALL_STRIDE + META_STRIDE;

export const DEFAULT_SEED = 'onair-2026';
export const SCENARIOS = Object.freeze(['auto', 'long-goal', 'save', 'counter']);
export const BUFFER_SECONDS_OPTIONS = Object.freeze([30, 60, 120, 180]);
