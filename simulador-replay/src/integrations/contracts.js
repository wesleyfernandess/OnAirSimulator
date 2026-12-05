// Camada comum de ações: teclado, Stream Deck, MIDI e adaptadores falam
// a mesma linguagem. Toda ação altera estado observável da sessão.

export const ACTIONS = Object.freeze([
  'CameraSelect', 'MarkIn', 'MarkOut', 'ReplayPlay', 'ReplayStop', 'ReplayLive',
  'ReplaySpeed', 'Jog', 'Shuttle', 'PlayerA', 'PlayerB', 'Cut', 'Mix',
  'GraphicsShow', 'GraphicsHide'
]);

export function applyAction(name, session, payload = {}) {
  const { engine, switcher, graphics } = session;
  if (!ACTIONS.includes(name)) return { action: name, ok: false, detail: 'ação desconhecida' };
  const playerId = payload.player || engine.selected;
  let detail = '';

  switch (name) {
    case 'CameraSelect':
      engine.setCamera(playerId, payload.cameraId);
      switcher?.select(payload.cameraId);
      detail = payload.cameraId;
      break;
    case 'MarkIn': engine.markIn(playerId, payload.tick ?? engine.tickFor(playerId)); break;
    case 'MarkOut': engine.markOut(playerId, payload.tick ?? engine.tickFor(playerId)); break;
    case 'ReplayPlay':
      if (engine.get(playerId).mode !== 'event') {
        const goal = engine.bus.latest('GOAL', 1)[0];
        if (goal) engine.prepareGoal(playerId, goal);
      }
      engine.play(playerId);
      break;
    case 'ReplayStop': engine.stop(playerId); break;
    case 'ReplayLive': engine.goLive(playerId); engine.onAir('live'); break;
    case 'ReplaySpeed': engine.setSpeed(playerId, payload.speed); detail = String(payload.speed); break;
    case 'Jog': engine.frameStep(playerId, payload.delta ?? 1); break;
    case 'Shuttle': engine.frameStep(playerId, payload.delta ?? 15); break;
    case 'PlayerA': engine.select('A'); break;
    case 'PlayerB': engine.select('B'); break;
    case 'Cut': switcher?.cut(); break;
    case 'Mix': switcher?.mix(payload.ms ?? 500); break;
    case 'GraphicsShow': graphics?.setLowerThird(payload.title || 'Grafismo', payload.subtitle || ''); break;
    case 'GraphicsHide': graphics?.hideLowerThird(); break;
    default: return { action: name, ok: false, detail: 'ação sem implementação' };
  }
  return { action: name, ok: true, detail };
}

export function actionStatus(session) {
  return {
    selectedPlayer: session.engine.selected,
    program: session.switcher?.program ?? null,
    graphics: session.graphics?.status() ?? null,
    players: session.engine.status().players
  };
}
