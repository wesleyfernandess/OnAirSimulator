// All visible text for the isolated Sports Engine / Replay panel.
// Every entry is a { pt, en, es } object or a data key. No UI file hardcodes prose.

export const REPLAY_LANGS = Object.freeze(['pt', 'en', 'es']);

export const REPLAY_TEXTS = Object.freeze({
  'panel.title': { pt: 'Sports Engine · Instant Replay', en: 'Sports Engine · Instant Replay', es: 'Sports Engine · Repetición instantánea' },
  'panel.open': { pt: 'Abrir replay', en: 'Open replay', es: 'Abrir repetición' },
  'panel.close': { pt: 'Fechar', en: 'Close', es: 'Cerrar' },
  'panel.subtitle': { pt: 'Simulação determinística · uma partida, oito câmeras', en: 'Deterministic simulation · one match, eight cameras', es: 'Simulación determinista · un partido, ocho cámaras' },

  'group.sources': { pt: 'Fontes', en: 'Sources', es: 'Fuentes' },
  'group.timeline': { pt: 'Linha do tempo', en: 'Timeline', es: 'Línea de tiempo' },
  'group.views': { pt: 'Ângulos', en: 'Angles', es: 'Ángulos' },
  'group.command': { pt: 'Direção', en: 'Director', es: 'Dirección' },

  'source.live': { pt: 'Ao vivo', en: 'Live', es: 'En vivo' },
  'source.a': { pt: 'Player A', en: 'Player A', es: 'Reproductor A' },
  'source.b': { pt: 'Player B', en: 'Player B', es: 'Reproductor B' },
  'player.select': { pt: 'Player', en: 'Player', es: 'Reproductor' },
  'camera.select': { pt: 'Câmera', en: 'Camera', es: 'Cámara' },
  'speed.select': { pt: 'Velocidade', en: 'Speed', es: 'Velocidad' },
  'speed.value': { pt: '{n}%', en: '{n}%', es: '{n}%' },

  'action.in': { pt: 'IN', en: 'IN', es: 'IN' },
  'action.out': { pt: 'OUT', en: 'OUT', es: 'OUT' },
  'action.jogBack': { pt: '−1 quadro', en: '−1 frame', es: '−1 fotograma' },
  'action.jogForward': { pt: '+1 quadro', en: '+1 frame', es: '+1 fotograma' },
  'action.play': { pt: 'Reproduzir', en: 'Play', es: 'Reproducir' },
  'action.pause': { pt: 'Pausar', en: 'Pause', es: 'Pausar' },
  'action.goLive': { pt: 'Volta ao vivo', en: 'Back to live', es: 'Volver a en vivo' },
  'action.createEvent': { pt: 'Criar evento', en: 'Create event', es: 'Crear evento' },
  'action.prepareGoal': { pt: 'Preparar gol', en: 'Prepare goal', es: 'Preparar gol' },
  'action.addPlaylist': { pt: 'Por na playlist', en: 'Add to playlist', es: 'Añadir a lista' },
  'action.run': { pt: 'Enviar', en: 'Send', es: 'Enviar' },
  'action.remove': { pt: 'Remover', en: 'Remove', es: 'Quitar' },

  'clip.default': { pt: 'Lance marcado', en: 'Marked play', es: 'Jugada marcada' },
  'clip.goal': { pt: 'Gol', en: 'Goal', es: 'Gol' },
  'playlist.title': { pt: 'Playlist', en: 'Playlist', es: 'Lista de reproducción' },
  'playlist.empty': { pt: 'Nenhum clipe salvo', en: 'No saved clips', es: 'Sin clips guardados' },
  'command.placeholder': { pt: 'Ex.: volta ao vivo, câmera 3, roda a 50%', en: 'E.g.: back to live, camera 3, play at 50%', es: 'Ej.: volver a en vivo, cámara 3, reproducir al 50%' },

  'status.selected': { pt: 'Selecionado', en: 'Selected', es: 'Seleccionado' },
  'status.source': { pt: 'No ar', en: 'On air', es: 'Al aire' },
  'status.camera': { pt: 'Câmera', en: 'Camera', es: 'Cámara' },
  'status.speed': { pt: 'Velocidade', en: 'Speed', es: 'Velocidad' },
  'status.buffer': { pt: 'Buffer', en: 'Buffer', es: 'Búfer' },
  'status.liveTick': { pt: 'Tick ao vivo', en: 'Live tick', es: 'Tick en vivo' },
  'status.playhead': { pt: 'Posição', en: 'Playhead', es: 'Posición' },
  'status.mode': { pt: 'Modo', en: 'Mode', es: 'Modo' },
  'status.in': { pt: 'IN', en: 'IN', es: 'IN' },
  'status.out': { pt: 'OUT', en: 'OUT', es: 'OUT' },
  'mode.live': { pt: 'Ao vivo', en: 'Live', es: 'En vivo' },
  'mode.event': { pt: 'Evento', en: 'Event', es: 'Evento' },
  'status.frames': { pt: '{n} quadros', en: '{n} frames', es: '{n} fotogramas' },
  'status.seconds': { pt: '{n} s', en: '{n} s', es: '{n} s' },

  'reply.live': { pt: 'Volta ao vivo.', en: 'Back to live.', es: 'Vuelta a en vivo.' },
  'reply.goalReady': { pt: 'Gol preparado no player {player}.', en: 'Goal prepared on player {player}.', es: 'Gol preparado en el reproductor {player}.' },
  'reply.goalMissing': { pt: 'Ainda não há gol registrado.', en: 'No goal has been recorded yet.', es: 'Todavía no hay un gol registrado.' },
  'reply.playerB': { pt: 'Player B selecionado.', en: 'Player B selected.', es: 'Reproductor B seleccionado.' },
  'reply.camera': { pt: 'Câmera {camera} no player {player}.', en: 'Camera {camera} on player {player}.', es: 'Cámara {camera} en el reproductor {player}.' },
  'reply.speed': { pt: 'Velocidade {n}% no player {player}.', en: 'Speed {n}% on player {player}.', es: 'Velocidad {n}% en el reproductor {player}.' },
  'reply.speedInvalid': { pt: 'Velocidade não disponível.', en: 'Speed not available.', es: 'Velocidad no disponible.' },
  'reply.slower': { pt: 'Mais lento.', en: 'Slower.', es: 'Más lento.' },
  'reply.play': { pt: 'Player {player} no ar{n}.', en: 'Player {player} on air{n}.', es: 'Reproductor {player} al aire{n}.' },
  'reply.pause': { pt: 'Reprodução pausada.', en: 'Playback paused.', es: 'Reproducción en pausa.' },
  'reply.jog': { pt: 'Passo de {n} quadro(s).', en: 'Moved {n} frame(s).', es: 'Avance de {n} fotograma(s).' },
  'reply.in': { pt: 'IN marcado no tick {n}.', en: 'IN marked at tick {n}.', es: 'IN marcado en el tick {n}.' },
  'reply.out': { pt: 'OUT marcado no tick {n}.', en: 'OUT marked at tick {n}.', es: 'OUT marcado en el tick {n}.' },
  'reply.event': { pt: 'Evento salvo: {name}.', en: 'Event saved: {name}.', es: 'Evento guardado: {name}.' },
  'reply.playlist': { pt: 'Clipe adicionado à playlist.', en: 'Clip added to the playlist.', es: 'Clip añadido a la lista.' },
  'reply.noEvent': { pt: 'Nenhum evento preparado neste player.', en: 'No event prepared on this player.', es: 'Ningún evento preparado en este reproductor.' },
  'reply.unknown': { pt: 'Comando sem ação vinculada.', en: 'Command has no linked action.', es: 'Comando sin acción vinculada.' },
  'reply.empty': { pt: 'Comando vazio.', en: 'Empty command.', es: 'Comando vacío.' },
  'reply.playSuffix': { pt: ' a {n}%', en: ' at {n}%', es: ' al {n}%' },

  'camera.1.name': { pt: 'Principal', en: 'Main', es: 'Principal' },
  'camera.1.desc': { pt: 'Plano geral elevado', en: 'High wide broadcast view', es: 'Plano general elevado' },
  'camera.2.name': { pt: 'Gol direito', en: 'Right goal', es: 'Portería derecha' },
  'camera.2.desc': { pt: 'Atrás do gol direito', en: 'Behind the right goal', es: 'Detrás de la portería derecha' },
  'camera.3.name': { pt: 'Gol esquerdo', en: 'Left goal', es: 'Portería izquierda' },
  'camera.3.desc': { pt: 'Atrás do gol esquerdo', en: 'Behind the left goal', es: 'Detrás de la portería izquierda' },
  'camera.4.name': { pt: 'Lateral móvel', en: 'Moving sideline', es: 'Lateral móvil' },
  'camera.4.desc': { pt: 'Acompanha a bola', en: 'Follows the ball', es: 'Sigue el balón' },
  'camera.5.name': { pt: 'Tática', en: 'Tactical', es: 'Táctica' },
  'camera.5.desc': { pt: 'Leitura da formação', en: 'Formation overview', es: 'Lectura de la formación' },
  'camera.6.name': { pt: 'Corner direito', en: 'Right corner', es: 'Córner derecho' },
  'camera.6.desc': { pt: 'Diagonal sobre a área', en: 'Diagonal into the box', es: 'Diagonal al área' },
  'camera.7.name': { pt: 'Corner esquerdo', en: 'Left corner', es: 'Córner izquierdo' },
  'camera.7.desc': { pt: 'Diagonal sobre a área', en: 'Diagonal into the box', es: 'Diagonal al área' },
  'camera.8.name': { pt: 'Aérea', en: 'Aerial', es: 'Aérea' },
  'camera.8.desc': { pt: 'Vista central de posicionamento', en: 'Central positioning view', es: 'Vista central de posición' },

  'team.blue': { pt: 'Azul', en: 'Blue', es: 'Azul' },
  'team.orange': { pt: 'Laranja', en: 'Orange', es: 'Naranja' }
});

export function txReplay(value, lang = 'pt') {
  if (value == null) return '';
  if (typeof value !== 'object') return String(value);
  const order = lang === 'pt' ? ['pt', 'en', 'es'] : lang === 'es' ? ['es', 'en', 'pt'] : ['en', 'pt', 'es'];
  for (const code of order) if (value[code] != null && value[code] !== '') return String(value[code]);
  return '';
}

export function tReplay(key, vars, lang = 'pt') {
  const text = txReplay(REPLAY_TEXTS[key], lang);
  if (!vars) return text;
  return text.replace(/\{(\w+)\}/g, (match, name) => (Object.prototype.hasOwnProperty.call(vars, name) ? String(vars[name]) : match));
}

export function detectReplayLang() {
  try {
    const raw = String(globalThis.document?.documentElement?.lang || globalThis.localStorage?.getItem('onair-idioma-v1') || 'pt');
    const code = raw.toLowerCase().split('-')[0];
    if (REPLAY_LANGS.includes(code)) return code;
  } catch { /* storage may be blocked */ }
  return 'pt';
}

function normalize(text) {
  return String(text || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
}

// Data-driven director command parser. Returns an intent, never executes anything.
export function parseReplayCommand(text, lang = 'pt') {
  const raw = normalize(text);
  if (!raw) return { intent: 'empty', args: {} };
  const percent = /(\d+)\s*%/.exec(raw);
  const speed = percent ? Number(percent[1]) / 100 : null;
  const camera = /cam(?:era)?\s*([1-8])/.exec(raw);

  if (/^(live|volta ao vivo|voltar ao vivo|volver a en vivo|back to live)$/.test(raw) || /volta.*vivo|volver.*vivo|back.*live/.test(raw)) return { intent: 'live', args: {} };
  if (/(prepara|prepare|preparar).*(gol|goal)/.test(raw)) return { intent: 'prepareGoal', args: {} };
  if (/player\s*b|replay\s*b|segundo replay|segundo repetidor/.test(raw)) return { intent: 'selectB', args: {} };
  if (camera) return { intent: 'setCamera', args: { cameraId: `cam-${camera[1]}` } };
  if (/mais lento|mais devagar|slower|slow down|mas lento/.test(raw)) return { intent: 'slower', args: speed == null ? {} : { speed } };
  if (/reproduz|reproduzir|reproducir|roda|rodar|play|rodar/.test(raw)) return { intent: 'play', args: speed == null ? {} : { speed } };
  if (/para|pare|pause|stop|pausa/.test(raw)) return { intent: 'pause', args: {} };
  if (/\bmarca\b.*\bin\b|\bmark\b.*\bin\b|^\s*in\s*$/.test(raw)) return { intent: 'markIn', args: {} };
  if (/\bmarca\b.*\bout\b|\bmark\b.*\bout\b|^\s*out\s*$/.test(raw)) return { intent: 'markOut', args: {} };
  if (/avan[cc]a|forward|next frame|quadro a frente/.test(raw)) return { intent: 'jog', args: { delta: 1 } };
  if (/retrocede|rewind|back one frame|quadro a tras|quadro atr[aá]s/.test(raw)) return { intent: 'jog', args: { delta: -1 } };
  if (speed != null) return { intent: 'setSpeed', args: { speed } };
  return { intent: 'unknown', args: {} };
}
