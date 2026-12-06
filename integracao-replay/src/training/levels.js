// [composição local reversível] origem: PR #33 / eddy/simulacao-replay @ debdcff
// arquivo de origem: simulador-replay/src/training/levels.js
// Autoria: Wesley Fernandes e colaboradores do OnAirSimulator.
// Licença: todos os direitos reservados (LICENSE do repositório). Uso restrito a homologação local.
// Árvore relativa preservada: imports relativos inalterados; lógica inalterada.
// Treinamento progressivo. Os meses avançados não bloqueiam o iniciante:
// ensinar montagem e operação básica vem antes de exigir performance.

export const LEVELS = Object.freeze([
  {
    id: 1, title: 'Assistido', cameras: 1,
    goal: 'Identificar um lance, marcar IN/OUT e reproduzi-lo uma vez.',
    steps: ['Observe o gol na câmera 1', 'Marque IN antes do gol', 'Marque OUT depois do gol', 'Reproduza a 50%', 'Volte ao vivo'],
    focus: ['GOAL', 'IN', 'OUT', 'PLAY', 'LIVE']
  },
  {
    id: 2, title: 'Iniciante', cameras: 2,
    goal: 'MarcarIN/OUT com precisão em duas câmeras.',
    steps: ['Compare duas perspectivas', 'Marque o início do lance', 'Marque o fim do lance', 'Confira a duração'],
    focus: ['IN', 'OUT', 'CAMERA']
  },
  {
    id: 3, title: 'Operador', cameras: 4,
    goal: 'Escolher o melhor ângulo entre quatro fontes sincronizadas.',
    steps: ['Abra as quatro câmeras', 'Encontre o mesmo gol em todas', 'Troque de ângulo sem perder o instante', 'Retorne ao vivo'],
    focus: ['CAMERA', 'SYNC', 'LIVE']
  },
  {
    id: 4, title: 'Intermediário', cameras: 4,
    goal: 'Usar câmera lenta, jog e shuttle com quadro a quadro.',
    steps: ['Prepare o evento', 'Reproduza a 25% ou 50%', 'Avançe e retroceda um quadro', 'Retorne ao vivo'],
    focus: ['SPEED', 'JOG', 'FRAME']
  },
  {
    id: 5, title: 'Profissional', cameras: 4,
    goal: 'Operar players A e B e atender comandos do diretor.',
    steps: ['Prepare o gol no player A', 'Prepare outro lance no player B', 'Atenda um comando do diretor', 'Coloque o replay no ar', 'Volte ao vivo'],
    focus: ['A', 'B', 'DIRECTOR', 'ONAIR']
  },
  {
    id: 6, title: 'Broadcast', cameras: 8,
    goal: 'Operar fontes adicionais e contingências sob pressão.',
    steps: ['Coordinate quatro câmeras e replay', 'Monte uma playlist', 'Trate falha de fonte', 'Retorne ao vivo'],
    focus: ['PLAYLIST', 'FAULT', 'LIVE'],
    limitation: 'Esta frente entrega quatro câmeras virtuais; oito fontes dependem de integração externa.'
  },
  {
    id: 7, title: 'Avaliação', cameras: 4,
    goal: 'Sessão completa sem assistência obrigatória.',
    steps: ['Identifique os lances', 'Prepare os replays', 'Atenda o diretor', 'Monte os melhores momentos', 'Retorne ao vivo'],
    focus: ['ALL']
  }
]);

export function getLevel(id) {
  return LEVELS.find((level) => level.id === id) || LEVELS[0];
}

export function evaluateLevel(levelId, { actions = {}, bus = null, engine = null, production = null } = {}) {
  const level = getLevel(levelId);
  const goals = bus ? bus.byType('GOAL') : [];
  const latestGoal = goals[goals.length - 1];
  const camerasUsed = engine ? (engine.camerasUsed?.size ?? 0) : 0;
  const checks = [];
  const add = (label, ok, detail = '') => checks.push({ label, ok: Boolean(ok), detail });

  add('Gol identificado na simulação', goals.length >= 1, `${goals.length} gol(s) registrado(s)`);
  add('IN marcado', actions.markedIn, '');
  add('OUT marcado', actions.markedOut, '');
  add('Reprodução executada', actions.played, '');
  add('Velocidade realmente alterada', actions.slowMotion || actions.speedChanged, '');
  add('Retorno ao vivo', actions.returnedLive, '');

  if (level.id >= 2) {
    const accurate = latestGoal && actions.markedIn && actions.markedOut
      && actions.inTick != null && actions.outTick != null
      && actions.inTick <= latestGoal.tick && actions.outTick >= latestGoal.tick;
    add('IN/OUT cobrem o lance', accurate, latestGoal ? `gol no tick ${latestGoal.tick}` : 'sem gol');
  }
  if (level.id >= 3) add('Troca sincronizada de câmera', camerasUsed >= 2, `${camerasUsed} câmera(s) usada(s)`);
  if (level.id >= 4) add('Jog/shuttle quadro a quadro', (actions.frameSteps || 0) >= 2, `${actions.frameSteps || 0} passos`);
  if (level.id >= 5) {
    add('Players A e B preparados', (actions.preparedPlayers || 0) >= 2, `${actions.preparedPlayers || 0} preparações`);
    add('Comando do diretor atendido', (actions.directorCommands || 0) >= 1, '');
  }
  if (level.id >= 6) {
    add('Eventos salvos para playlist', (actions.eventsCreated || 0) >= 2, `${actions.eventsCreated || 0} eventos`);
    add('Cortes executados no switcher', (production?.switcher?.cuts || 0) >= 2, `${production?.switcher?.cuts || 0} cortes`);
    add('Grafismo atualizado', (production?.graphics?.manualUpdates || 0) + (production?.graphics?.autoUpdates || 0) >= 1, '');
    add('Falha de transmissão recuperada', (production?.streaming?.faultsRecovered || 0) >= 1, `${production?.streaming?.faultsInjected || 0} falhas injetadas`);
  }
  if (level.id >= 7) {
    add('Transmissão simulada iniciada', (production?.streaming?.starts || 0) >= 1, '');
    add('Áudio seguindo a fonte', (production?.audio?.followVideo || 0) > 0, '');
  }

  const relevant = level.id === 1 ? checks.slice(1, 5) : checks;
  const passedCount = relevant.filter((check) => check.ok).length;
  const score = Math.round((passedCount / Math.max(1, relevant.length)) * 100);
  const errors = relevant.filter((check) => !check.ok).map((check) => check.label);
  const tips = [];
  if (!actions.markedIn) tips.push('Marque IN alguns segundos ANTES do lance.');
  if (!actions.markedOut) tips.push('Marque OUT depois do desfecho do lance.');
  if (!actions.slowMotion) tips.push('Use 50% para observar o movimento com mais clareza.');
  if (camerasUsed < 2 && level.id >= 3) tips.push('Reproduza o mesmo lance em outro ângulo.');
  if (!actions.returnedLive) tips.push('Sempre retorne ao vivo depois do replay.');
  if (level.id >= 6 && production && (production.streaming?.faultsRecovered || 0) < 1) {
    tips.push('Injete uma falha no destino simulado e execute a recuperação.');
  }

  return {
    levelId: level.id, title: level.title, score,
    passed: passedCount === relevant.length,
    checks, errors, tips,
    limitation: level.limitation || null
  };
}
