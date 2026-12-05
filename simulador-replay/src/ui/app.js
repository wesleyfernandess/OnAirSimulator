// Aplicação de homologação: partida contínua + quatro câmeras + replay real.
// Nenhum botão aqui é decorativo: todos alteram estado observável da sessão.

import { TICK_RATE, TICK_MS, SNAPSHOT_STRIDE, DEFAULT_SEED, BUFFER_SECONDS_OPTIONS } from '../core/constants.js';
import { Match, readMeta } from '../world/match.js';
import { SnapshotRingBuffer } from '../recording/ring-buffer.js';
import { CAMERAS, getCamera } from '../cameras/cameras.js';
import { renderCamera, formatTimecode } from '../cameras/renderer.js';
import { ReplayEngine, SPEEDS } from '../replay/replay-engine.js';
import { LEVELS, getLevel, evaluateLevel } from '../training/levels.js';
import { loadProgress, recordResult, savePlaylist } from '../training/progress.js';
import { AudioSynth } from '../audio/synth.js';

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
let seed = params.get('seed') || DEFAULT_SEED;
let scenario = params.get('scenario') || 'auto';
let bufferSeconds = Number(params.get('buffer') || 60);
if (!BUFFER_SECONDS_OPTIONS.includes(bufferSeconds)) bufferSeconds = 60;

let match;
let buffer;
let engine;
let pausedLive = false;
let playlist = [];
let playlistIndex = -1;
let playlistRunning = false;
let playlistAdvanceAt = 0;
let lastEventCount = -1;
let lastHudAt = 0;
let frames = 0;
let fps = 0;
let fpsAt = performance.now();
let statusMessage = 'Motor iniciado';
let draggingTimeline = false;
let cameraCount = 4;
const synth = new AudioSynth();

function bootstrap() {
  match = new Match({ seed, scenario, matchId: `match-${seed}` });
  buffer = new SnapshotRingBuffer({ stride: SNAPSHOT_STRIDE, seconds: bufferSeconds, tickRate: TICK_RATE });
  buffer.push(match.tick, match.snapshot());
  engine = new ReplayEngine({ match, buffer, bus: match.bus });
  match.bus.on('*', (event) => synth.onEvent(event));
  playlist = [];
  playlistIndex = -1;
  playlistRunning = false;
  lastEventCount = -1;
  $('scenario').value = scenario;
  $('bufferSeconds').value = String(bufferSeconds);
  statusMessage = `Sessão ${seed} · cenário ${scenario}`;
}

function buildCameraTiles() {
  const grid = $('isoGrid');
  grid.innerHTML = '';
  for (const camera of CAMERAS.slice(0, cameraCount)) {
    const tile = document.createElement('div');
    tile.className = 'cam';
    tile.dataset.cam = camera.id;
    tile.innerHTML = `<canvas></canvas><button class="pick" title="Selecionar câmera">${camera.label}</button>`;
    tile.querySelector('.pick').addEventListener('click', () => {
      engine.setCamera(engine.selected, camera.id);
      engine.onAir(engine.outputSource === 'live' ? 'live' : engine.outputSource, camera.id);
      statusMessage = `${camera.label} selecionada no player ${engine.selected}`;
    });
    grid.appendChild(tile);
  }
}

function fit(canvas, scale = 1) {
  const w = Math.max(1, Math.round(canvas.clientWidth * scale));
  const h = Math.max(1, Math.round(canvas.clientHeight * scale));
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  return canvas.getContext('2d');
}

function currentOutput() {
  if (engine.outputSource === 'live') return { snapshot: buffer.get(match.tick) || match.snapshot(), label: 'LIVE' };
  const player = engine.get(engine.outputSource);
  return { snapshot: engine.snapshotFor(player.id), label: `REPLAY ${engine.outputSource}` };
}

function renderAll() {
  const output = currentOutput();
  const activePlayer = engine.get();
  const outputMeta = readMeta(output.snapshot);
  const score = { blue: outputMeta.scoreBlue, orange: outputMeta.scoreOrange };
  const previewSnapshot = engine.snapshotFor(activePlayer.id);
  const previewCamera = getCamera(activePlayer.cameraId);

  const tiles = [...$('isoGrid').children];
  for (let index = 0; index < tiles.length; index += 1) {
    const tile = tiles[index];
    const camera = getCamera(tile.dataset.cam);
    // Câmeras 5-8 são thumbnails: resolução adaptativa preserva 60 fps.
    const ctx = fit(tile.querySelector('canvas'), index < 4 ? 1 : 0.55);
    renderCamera(ctx, camera, output.snapshot, {
      recording: true,
      selected: camera.id === engine.outputCamera,
      mode: output.label,
      score,
      clockMs: outputMeta.clockMs
    });
    tile.classList.toggle('sel', camera.id === engine.outputCamera);
  }
  const previewCtx = fit($('previewCanvas'));
  renderCamera(previewCtx, previewCamera, previewSnapshot, {
    selected: true, mode: activePlayer.mode === 'event' ? `PLAYER ${activePlayer.id}` : 'LIVE', score
  });
  const programCtx = fit($('programCanvas'));
  renderCamera(programCtx, getCamera(engine.outputCamera), output.snapshot, { selected: true, mode: output.label, score });
  drawTimeline();
}

function drawTimeline() {
  const ctx = fit($('timelineCanvas'));
  const width = ctx.canvas.width;
  const height = ctx.canvas.height;
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = '#101215';
  ctx.fillRect(0, 0, width, height);
  const oldest = buffer.oldestTick;
  const newest = buffer.newestTick;
  if (oldest == null || newest == null || newest <= oldest) {
    ctx.fillStyle = '#8d96a3';
    ctx.font = '600 12px "Barlow Condensed", Barlow, sans-serif';
    ctx.fillText('Aguardando buffer…', 8, 18);
    return;
  }
  const left = 34;
  const right = width - 8;
  const span = newest - oldest;
  const xOf = (tick) => left + ((tick - oldest) / span) * (right - left);
  const laneHeight = (height - 8) / cameraCount;
  for (let i = 0; i < cameraCount; i += 1) {
    const y = 4 + i * laneHeight;
    ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.025)' : 'rgba(255,255,255,0.05)';
    ctx.fillRect(left, y, right - left, laneHeight - 2);
    ctx.fillStyle = '#8d96a3';
    ctx.font = '600 10px "Barlow Condensed", Barlow, sans-serif';
    ctx.fillText(`CAM ${i + 1}`, 4, y + laneHeight / 2);
  }
  const colours = { GOAL: '#ffb21e', SAVE: '#2fcf63', SHOT: '#d8e34a', FOUL: '#ec3b32', MANUAL: '#39a9ff', PASS: '#6c8e80' };
  for (const event of match.bus.events) {
    if (event.tick < oldest || event.tick > newest) continue;
    const x = xOf(event.tick);
    ctx.strokeStyle = colours[event.type] || '#6c8e80';
    ctx.lineWidth = event.type === 'GOAL' ? 2 : 1;
    ctx.beginPath();
    ctx.moveTo(x, 4);
    ctx.lineTo(x, height - 4);
    ctx.stroke();
    if (event.type === 'GOAL') {
      ctx.fillStyle = colours.GOAL;
      ctx.font = 'bold 9px "Barlow Condensed", Barlow, sans-serif';
      ctx.fillText('GOL', Math.min(x + 3, right - 26), 12);
    }
  }
  const player = engine.get();
  for (const [tick, colour, label] of [
    [player.inTick, '#2fcf63', 'IN'], [player.outTick, '#ec3b32', 'OUT']
  ]) {
    if (tick == null || tick < oldest || tick > newest) continue;
    const x = xOf(tick);
    ctx.strokeStyle = colour;
    ctx.lineWidth = 1.5;
    ctx.setLineDash([3, 3]);
    ctx.beginPath(); ctx.moveTo(x, 4); ctx.lineTo(x, height - 4); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = colour;
    ctx.font = 'bold 9px "Barlow Condensed", Barlow, sans-serif';
    ctx.fillText(label, Math.min(x + 3, right - 22), height - 6);
  }
  const playhead = xOf(Math.max(oldest, Math.min(newest, engine.tickFor())));
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(playhead, 2); ctx.lineTo(playhead, height - 2); ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.moveTo(playhead - 4, 2); ctx.lineTo(playhead + 4, 2); ctx.lineTo(playhead, 7); ctx.fill();
}

function eventName(event) {
  if (event.type === 'GOAL') return `Gol · ${event.teamId === 'blue' ? 'Azul' : 'Laranja'}`;
  if (event.type === 'SAVE') return 'Defesa do goleiro';
  if (event.type === 'SHOT') return 'Finalização';
  if (event.type === 'FOUL') return 'Falta';
  if (event.type === 'MANUAL') return event.name || 'Lance marcado';
  if (event.type === 'KICKOFF') return 'Saída de bola';
  if (event.type === 'OUT') return 'Bola fora';
  return event.type;
}

function updateEventList() {
  if (lastEventCount === match.bus.events.length) return;
  lastEventCount = match.bus.events.length;
  const list = $('eventList');
  list.innerHTML = '';
  for (const event of match.bus.latest(null, 60)) {
    const row = document.createElement('div');
    row.className = 'event-row';
    row.title = `tick ${event.tick} · ${event.type}`;
    const colour = event.type === 'GOAL' ? '#ffb21e' : event.type === 'SAVE' ? '#2fcf63' : event.type === 'MANUAL' ? '#39a9ff' : '#6c8e80';
    row.innerHTML = `<i class="dot" style="background:${colour}"></i><span class="name">${eventName(event)}</span><span class="tc">${formatTimecode(event.timestampMs)}</span>`;
    row.addEventListener('click', () => {
      if (event.inTick != null) engine.prepare(engine.selected, event);
      else engine.prepareGoal(engine.selected, event);
      statusMessage = `${eventName(event)} preparado no player ${engine.selected}`;
    });
    list.appendChild(row);
  }
  $('eventCount').textContent = String(match.bus.events.length);
}

function updatePlaylist() {
  const box = $('playlist');
  box.innerHTML = '';
  playlist.forEach((event, index) => {
    const row = document.createElement('span');
    row.className = 'playlist-row';
    row.dataset.index = String(index);
    row.innerHTML = `<button data-act="prepare" title="Preparar no player A">${index + 1}. ${eventName(event).slice(0, 13)}</button>`
      + '<button data-act="up" title="Subir">↑</button><button data-act="down" title="Descer">↓</button>'
      + '<button data-act="rename" title="Renomear">✎</button><button data-act="remove" title="Remover">×</button>';
    box.appendChild(row);
  });
  if (!playlist.length) box.textContent = 'Vazia — salve eventos marcados.';
}

$('playlist').addEventListener('click', (event) => {
  const button = event.target.closest('button[data-act]');
  if (!button) return;
  const index = Number(button.closest('.playlist-row').dataset.index);
  const act = button.dataset.act;
  if (act === 'prepare') engine.prepare('A', playlist[index]);
  if (act === 'remove') playlist.splice(index, 1);
  if (act === 'up' && index > 0) [playlist[index - 1], playlist[index]] = [playlist[index], playlist[index - 1]];
  if (act === 'down' && index < playlist.length - 1) [playlist[index + 1], playlist[index]] = [playlist[index], playlist[index + 1]];
  if (act === 'rename') {
    const name = window.prompt('Novo nome do evento:', eventName(playlist[index]));
    if (name) playlist[index] = { ...playlist[index], name };
  }
  updatePlaylist();
  statusMessage = `Playlist atualizada (${playlist.length} evento(s)).`;
});

function updateHud() {
  const meta = readMeta(buffer.get(match.tick) || match.snapshot());
  $('scoreBlue').textContent = String(meta.scoreBlue);
  $('scoreOrange').textContent = String(meta.scoreOrange);
  $('clock').textContent = formatTimecode(meta.clockMs);
  const stats = buffer.stats();
  $('bufferInfo').textContent = `${bufferSeconds}s · ${stats.seconds.toFixed(1)}s`;

  for (const id of ['A', 'B']) {
    const player = engine.get(id);
    const card = $(`card${id}`);
    card.classList.toggle('selected', engine.selected === id);
    const state = $(`state${id}`);
    state.textContent = player.mode === 'event'
      ? `${player.playing ? '▶ REPRODUZINDO' : '⏸ PREPARADO'} · ${formatTimecode(player.playhead * TICK_MS)}`
      : '● AO VIVO';
    state.classList.toggle('replay', player.mode === 'event');
    $(`meta${id}`).textContent = `IN ${player.inTick ?? '—'} · OUT ${player.outTick ?? '—'} · ${Math.round(player.speed * 100)}% · ${player.cameraId}`;
  }
  $('previewLabel').textContent = `${getCamera(engine.get().cameraId).label} · PLAYER ${engine.selected}`;
  $('programLabel').textContent = engine.outputSource === 'live'
    ? `AO VIVO · ${getCamera(engine.outputCamera).label}`
    : `REPLAY ${engine.outputSource} · ${getCamera(engine.outputCamera).label}`;
  $('timelineInfo').textContent = `tick ${engine.tickFor()} · ${stats.count}/${stats.capacity} quadros · ${stats.pinnedEvents} eventos fixados`;
  $('statusText').textContent = statusMessage;
  $('perfText').textContent = `${fps} fps · ${Math.round(stats.bytes / 1024)} KB buffer · ${match.bus.events.length} eventos`;
  for (const button of document.querySelectorAll('[data-speed]')) {
    button.classList.toggle('active', Number(button.dataset.speed) === engine.get().speed);
  }
  updateEventList();
}

function runPlaylist(now) {
  if (!playlistRunning || playlist.length === 0) return;
  const player = engine.get('A');
  if (player.mode !== 'event' || !player.playing || player.playhead < player.outTick) return;
  if (now < playlistAdvanceAt) return;
  playlistIndex += 1;
  if (playlistIndex >= playlist.length) {
    playlistRunning = false;
    engine.goLive('A');
    engine.onAir('live');
    statusMessage = 'Playlist concluída. Volta ao vivo.';
    return;
  }
  engine.prepare('A', playlist[playlistIndex]);
  engine.play('A');
  engine.onAir('A');
  statusMessage = `Playlist: lance ${playlistIndex + 1}/${playlist.length}`;
}

let last = performance.now();
let accumulator = 0;
function frame(now) {
  const dt = Math.min(100, now - last);
  last = now;
  frames += 1;
  if (now - fpsAt >= 1000) { fps = Math.round(frames * 1000 / (now - fpsAt)); frames = 0; fpsAt = now; }

  if (!pausedLive) {
    accumulator += dt;
    let guard = 0;
    while (accumulator >= TICK_MS && guard < 8) {
      match.step();
      buffer.push(match.tick, match.snapshot());
      accumulator -= TICK_MS;
      guard += 1;
    }
  }
  engine.step(dt);
  const latestGoal = match.bus.latest('GOAL', 1)[0];
  synth.setCrowd(latestGoal && match.tick - latestGoal.tick < 90 ? 0.9 : 0.15);
  runPlaylist(now);
  renderAll();
  if (now - lastHudAt > 120) { updateHud(); lastHudAt = now; }
  requestAnimationFrame(frame);
}

let mediaRecorder = null;
let recordedChunks = [];
function toggleRecording() {
  const button = $('btnRecord');
  if (mediaRecorder && mediaRecorder.state === 'recording') {
    mediaRecorder.stop();
    button.textContent = '● Gravar';
    return;
  }
  const canvas = $('programCanvas');
  if (typeof MediaRecorder === 'undefined' || typeof canvas.captureStream !== 'function') {
    statusMessage = 'Gravação indisponível neste navegador.';
    return;
  }
  const stream = canvas.captureStream(30);
  const mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp8')
    ? 'video/webm;codecs=vp8'
    : (MediaRecorder.isTypeSupported('video/webm') ? 'video/webm' : undefined);
  recordedChunks = [];
  mediaRecorder = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
  mediaRecorder.ondataavailable = (event) => { if (event.data.size) recordedChunks.push(event.data); };
  mediaRecorder.onstop = () => {
    const blob = new Blob(recordedChunks, { type: 'video/webm' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `onair-replay-${Date.now()}.webm`;
    link.click();
    URL.revokeObjectURL(url);
    statusMessage = `Vídeo exportado: ${(blob.size / 1024).toFixed(0)} KB.`;
  };
  mediaRecorder.start();
  button.textContent = '■ Parar';
  statusMessage = 'Gravando o PROGRAM em WebM…';
}

function markRange(seconds) {
  const live = match.tick;
  engine.markIn('A', Math.max(buffer.oldestTick ?? 0, live - seconds * TICK_RATE));
  engine.markOut('A', live);
  const event = engine.createEvent('A', `Últimos ${seconds}s`);
  if (event) {
    playlist.push(event);
    engine.prepare('A', event);
    engine.setSpeed('A', 0.5);
    updatePlaylist();
  }
  statusMessage = `${seconds}s marcados e preparados no player A a 50%`;
}

function wireControls() {
  $('btnCameraCount').addEventListener('click', () => {
    cameraCount = cameraCount === 4 ? 8 : 4;
    $('btnCameraCount').textContent = `${cameraCount} câmeras`;
    buildCameraTiles();
    statusMessage = `Multiview com ${cameraCount} fontes.`;
  });
  $('btnAudio').addEventListener('click', () => {
    if (synth.enabled) {
      synth.disable();
      $('btnAudio').textContent = '🔇 Áudio';
      statusMessage = 'Áudio sintético desligado.';
    } else if (synth.enable()) {
      $('btnAudio').textContent = '🔊 Áudio';
      statusMessage = 'Áudio sintético ligado (sem arquivos externos).';
    } else {
      statusMessage = 'Web Audio indisponível neste navegador.';
    }
  });
  $('btnRestart').addEventListener('click', () => { bootstrap(); statusMessage = 'Partida reiniciada com a mesma semente.'; });
  $('btnPauseLive').addEventListener('click', () => {
    pausedLive = !pausedLive;
    $('btnPauseLive').textContent = pausedLive ? '▶ Ao vivo' : 'Ⅱ Ao vivo';
    statusMessage = pausedLive ? 'Simulação pausada (replay continua disponível).' : 'Simulação retomada.';
  });
  $('scenario').addEventListener('change', (e) => { scenario = e.target.value; bootstrap(); });
  $('bufferSeconds').addEventListener('change', (e) => { bufferSeconds = Number(e.target.value); bootstrap(); });

  for (const card of [$('cardA'), $('cardB')]) {
    card.querySelector('.player-head').addEventListener('click', () => {
      engine.select(card.id === 'cardA' ? 'A' : 'B');
      statusMessage = `Player ${engine.selected} selecionado.`;
    });
    card.querySelectorAll('[data-action]').forEach((button) => {
      button.addEventListener('click', () => {
        const id = card.id === 'cardA' ? 'A' : 'B';
        const tick = engine.tickFor(id);
        if (button.dataset.action === 'in') engine.markIn(id, tick);
        if (button.dataset.action === 'out') engine.markOut(id, tick);
        if (button.dataset.action === 'save') {
          const event = engine.createEvent(id);
          if (event) { playlist.push(event); updatePlaylist(); }
        }
        if (button.dataset.action === 'onair') engine.onAir(id, engine.get(id).cameraId);
      });
    });
  }

  for (const button of document.querySelectorAll('[data-speed]')) {
    button.addEventListener('click', () => { engine.setSpeed(engine.selected, Number(button.dataset.speed)); });
  }
  $('btnLive').addEventListener('click', () => { engine.goLive(engine.selected); engine.onAir('live'); statusMessage = 'Retorno ao vivo.'; });
  $('btnPlay').addEventListener('click', () => { engine.play(engine.selected); engine.onAir(engine.selected); statusMessage = `Player ${engine.selected} no ar.`; });
  $('btnPause').addEventListener('click', () => engine.pause(engine.selected));
  $('btnStop').addEventListener('click', () => { engine.stop(engine.selected); engine.onAir('live'); });
  $('btnPrevQuad').addEventListener('click', () => engine.frameStep(engine.selected, -1));
  $('btnNextQuad').addEventListener('click', () => engine.frameStep(engine.selected, 1));
  $('btnJogBack').addEventListener('click', () => engine.frameStep(engine.selected, -15));
  $('btnJogFwd').addEventListener('click', () => engine.frameStep(engine.selected, 15));
  $('btnGoIn').addEventListener('click', () => engine.goToIn(engine.selected));
  $('btnGoOut').addEventListener('click', () => engine.goToOut(engine.selected));
  $('btnRecord').addEventListener('click', toggleRecording);
  $('btnLast5').addEventListener('click', () => markRange(5));
  $('btnLast10').addEventListener('click', () => markRange(10));
  $('btnPlaylist').addEventListener('click', () => {
    if (!playlist.length) { statusMessage = 'Playlist vazia: marque e salve eventos primeiro.'; return; }
    playlistRunning = true;
    playlistIndex = -1;
    playlistAdvanceAt = performance.now() + 300;
  });
  $('btnSavePlaylist').addEventListener('click', () => {
    if (!playlist.length) { statusMessage = 'Playlist vazia: marque e salve eventos primeiro.'; return; }
    const saved = savePlaylist(`Playlist ${new Date().toLocaleTimeString('pt-BR')}`, playlist);
    statusMessage = `${saved.name} salva localmente com ${saved.events.length} evento(s).`;
  });

  const sendDirector = () => {
    const result = engine.command($('directorInput').value);
    $('directorReply').textContent = result.reply;
    statusMessage = `Diretor: ${result.reply}`;
    $('directorInput').value = '';
  };
  $('btnDirector').addEventListener('click', sendDirector);
  $('directorInput').addEventListener('keydown', (e) => { if (e.key === 'Enter') sendDirector(); });
  document.querySelectorAll('[data-cmd]').forEach((button) => {
    button.addEventListener('click', () => {
      $('directorInput').value = button.dataset.cmd;
      sendDirector();
    });
  });

  const canvas = $('timelineCanvas');
  const seekFromEvent = (event) => {
    const rect = canvas.getBoundingClientRect();
    const x = (event.clientX - rect.left) * (canvas.width / rect.width);
    const oldest = buffer.oldestTick;
    const newest = buffer.newestTick;
    if (oldest == null || newest == null || newest <= oldest) return;
    const ratio = (x - 34) / Math.max(1, canvas.width - 42);
    engine.seek(engine.selected, oldest + ratio * (newest - oldest));
  };
  canvas.addEventListener('pointerdown', (e) => { draggingTimeline = true; canvas.setPointerCapture(e.pointerId); seekFromEvent(e); });
  canvas.addEventListener('pointermove', (e) => { if (draggingTimeline) seekFromEvent(e); });
  canvas.addEventListener('pointerup', () => { draggingTimeline = false; });

  $('levelSelect').addEventListener('change', () => {
    const level = getLevel(Number($('levelSelect').value));
    $('levelLabel').textContent = String(level.id);
    $('levelSteps').innerHTML = level.steps.map((step) => `<li>${step}</li>`).join('');
    $('trainingResult').textContent = `Objetivo: ${level.goal}${level.limitation ? `\nLimitação: ${level.limitation}` : ''}`;
  });
  $('btnEvaluate').addEventListener('click', () => {
    const result = evaluateLevel(Number($('levelSelect').value), { actions: engine.actions, bus: match.bus, engine });
    const progress = recordResult(result.levelId, result);
    $('progressInfo').textContent = `Níveis liberados: ${progress.unlocked.join(', ')}`;
    $('trainingResult').textContent = `Nota ${result.score}/100 · ${result.passed ? 'APROVADO' : 'EM TREINO'}\n`
      + result.checks.map((c) => `${c.ok ? '✓' : '✗'} ${c.label}`).join('\n')
      + (result.tips.length ? `\nDicas: ${result.tips.join(' ')}` : '');
    statusMessage = `Avaliação nível ${result.levelId}: ${result.score}/100`;
  });

  document.addEventListener('keydown', (e) => {
    if (['INPUT', 'SELECT', 'TEXTAREA'].includes(document.activeElement?.tagName)) return;
    const key = e.key.toLowerCase();
    if (key === ' ') { e.preventDefault(); engine.get().playing ? engine.pause() : engine.play(); }
    if (key === 'i') engine.markIn(engine.selected, engine.tickFor());
    if (key === 'o') engine.markOut(engine.selected, engine.tickFor());
    if (key === 'l') { engine.goLive(engine.selected); engine.onAir('live'); }
    if (key === 'a' || key === 'b') engine.select(key.toUpperCase());
    if (['1', '2', '3', '4', '5', '6', '7', '8'].includes(key)) engine.setCamera(engine.selected, `cam-${key}`);
    if (key === 'arrowleft') { e.preventDefault(); engine.frameStep(engine.selected, -1); }
    if (key === 'arrowright') { e.preventDefault(); engine.frameStep(engine.selected, 1); }
  });
}

buildCameraTiles();
bootstrap();
wireControls();
$('levelSelect').dispatchEvent(new Event('change'));
$('progressInfo').textContent = `Níveis liberados: ${loadProgress().unlocked.join(', ')}`;
updatePlaylist();
updateHud();
requestAnimationFrame(frame);

// Superfície de inspeção para testes de homologação no navegador.
window.OnAirReplay = {
  get match() { return match; },
  get buffer() { return buffer; },
  get engine() { return engine; },
  get levels() { return LEVELS; },
  SPEEDS,
  synth,
  restart: bootstrap,
  setScenario(value) { scenario = value; bootstrap(); }
};
