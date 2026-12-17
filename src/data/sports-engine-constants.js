// Pure data contracts for the deterministic sports engine.
// Units: metres (x/y/z), seconds (DT), milliseconds (TICK_MS). Origin: centre of the pitch.
// No DOM, no clock, no randomness, no external imports.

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
  { id: 'blue', name: { pt: 'Azul', en: 'Blue', es: 'Azul' }, dir: 1, color: '#39a9ff' },
  { id: 'orange', name: { pt: 'Laranja', en: 'Orange', es: 'Naranja' }, dir: -1, color: '#ff8b3d' }
]);
export const ROLES = Object.freeze(['GK', 'DEF', 'MID', 'FWD']);
export const STATE_CODES = Object.freeze(['kickoff', 'playing', 'goal', 'foul', 'ended']);

// Snapshot layout: 22 players * 6 floats + ball (8) + match meta (7) = 147 floats.
export const PLAYER_STRIDE = 6;
export const BALL_STRIDE = 8;
export const META_STRIDE = 7;
export const PLAYER_OFFSET = 0;
export const BALL_OFFSET = PLAYERS_PER_TEAM * 2 * PLAYER_STRIDE;
export const META_OFFSET = BALL_OFFSET + BALL_STRIDE;
export const SNAPSHOT_STRIDE = META_OFFSET + META_STRIDE;

export const DEFAULT_SEED = 'onair-2026';
export const SCENARIOS = Object.freeze(['auto', 'long-goal', 'save', 'counter']);
export const BUFFER_SECONDS_OPTIONS = Object.freeze([30, 60, 120, 180]);
export const SPEEDS = Object.freeze([0.1, 0.25, 0.5, 0.75, 1, 1.5, 2]);
