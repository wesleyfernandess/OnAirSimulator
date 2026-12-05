// Produção integrada: UMA partida alimenta switcher, GC, áudio e streaming
// simulado. Nenhum módulo cria uma simulação própria.

import { TICK_MS, TICK_RATE, SNAPSHOT_STRIDE, DEFAULT_SEED } from '../core/constants.js';
import { Match, readMeta } from '../world/match.js';
import { SnapshotRingBuffer } from '../recording/ring-buffer.js';
import { getCamera } from '../cameras/cameras.js';
import { renderCamera, formatTimecode } from '../cameras/renderer.js';
import { ReplayEngine } from '../replay/replay-engine.js';
import { evaluateLevel } from '../training/levels.js';
import { recordResult } from '../training/progress.js';
import { Switcher, buildSources } from '../production/switcher.js';
import { GraphicsEngine } from '../production/graphics.js';
import { AudioMixer, CHANNELS } from '../production/audio.js';
import { StreamingStation, FAULTS } from '../production/streaming.js';

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
let scenario = params.get('scenario') || 'long-goal';
let seed = params.get('seed') || DEFAULT_SEED;

let match;
let buffer;
let engine;
let switcher;
let graphics;
let audio;
let streaming;
let statusMessage = 'Produção iniciada';
let lastHudAt = 0;
let frames = 0;
let fps = 0;
let fpsAt = performance.now();

const TILES = [
  ...['cam-1', 'cam-2', 'cam-3', 'cam-4'].map((id, i) => ({ id, label: `CAM ${i + 1}`, kind: 'camera', cameraId: id })),
  { id: 'replay-a', label: 'REPLAY A', kind: 'replay', playerId: 'A' },
  { id: 'replay-b', label: 'REPLAY B', kind: 'replay', playerId: 'B' }
];

function bootstrap() {
  match = new Match({ seed, scenario, matchId: `produção-${seed}` });
  buffer = new SnapshotRingBuffer({ stride: SNAPSHOT_STRIDE, seconds: 60, tickRate: TICK_RATE });
  buffer.push(match.tick, match.snapshot());
  engine = new ReplayEngine({ match, buffer, bus: match.bus });
  switcher = new Switcher(buildSources());
  graphics = new GraphicsEngine();
  audio = new AudioMixer();
  streaming = new StreamingStation();
  match.bus.on('*', (event) => {
    graphics.onEvent(event);
    audio.onEvent(event);
  });
  $('scenario').value = scenario;
  statusMessage = `Produção ${seed} · ${scenario}`;
}

function fit(canvas) {
  const w = Math.max(1, canvas.clientWidth | 0);
  const h = Math.max(1, canvas.clientHeight | 0);
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  return canvas.getContext('2d');
}

function buildTiles() {
  const grid = $('multiview');
  grid.innerHTML = '';
  for (const tile of TILES) {
    const el = document.createElement('div');
    el.className = 'mv-tile';
    el.dataset.source = tile.id;
    el.innerHTML = `<canvas></canvas><span class="name">${tile.label}</span>`;
    el.addEventListener('click', () => {
      switcher.select(tile.id);
      statusMessage = `${tile.label} em PREVIEW`;
    });
    grid.appendChild(el);
  }
}

function buildSourceButtons() {
  const box = $('sources');
  box.innerHTML = '';
  for (const source of buildSources()) {
    const button = document.createElement('button');
    button.dataset.source = source.id;
    button.textContent = source.label;
    button.addEventListener('click', () => {
      switcher.select(source.id);
      statusMessage = `${source.label} em PREVIEW`;
    });
    box.appendChild(button);
  }
}

function buildFaders() {
  const box = $('faders');
  box.innerHTML = '';
  for (const id of CHANNELS) {
    const label = { ambient: 'Ambiente', crowd: 'Torcida', narration: 'Narração', replay: 'Replay' }[id];
    const row = document.createElement('div');
    row.className = 'fader';
    row.innerHTML = `<span>${label}</span><input type="range" min="0" max="1" step="0.05" value="0.5" data-gain="${id}"><button data-mute="${id}">M</button><div class="meter" data-meter="${id}"><i></i></div>`;
    row.querySelector('[data-gain]').addEventListener('input', (e) => audio.setGain(id, Number(e.target.value)));
    row.querySelector('[data-mute]').addEventListener('click', () => audio.toggleMute(id));
    box.appendChild(row);
  }
}

function resolveSource(sourceId) {
  const source = switcher.source(sourceId);
  if (source.kind === 'camera') {
    return { snapshot: buffer.get(match.tick) || match.snapshot(), camera: getCamera(source.cameraId), mode: 'LIVE' };
  }
  if (source.kind === 'replay') {
    const player = engine.get(source.playerId);
    return { snapshot: engine.snapshotFor(player.id), camera: getCamera(player.cameraId), mode: `REPLAY ${source.playerId}` };
  }
  if (source.kind === 'graphics') {
    return { snapshot: buffer.get(match.tick) || match.snapshot(), graphicsOnly: true };
  }
  if (source.kind === 'media') return { slides: true };
  return { black: true };
}

function renderSource(ctx, sourceId, options = {}) {
  const w = ctx.canvas.width;
  const h = ctx.canvas.height;
  ctx.clearRect(0, 0, w, h);
  if (switcher.ftb) {
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, w, h);
    return;
  }
  const resolved = resolveSource(sourceId);
  if (resolved.black) {
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#8d96a3';
    ctx.font = '700 13px "Barlow Condensed", Barlow, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PRETO', w / 2, h / 2);
    ctx.textAlign = 'left';
    return;
  }
  if (resolved.slides) {
    ctx.fillStyle = '#101a21';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#e9ecf1';
    ctx.font = `700 ${Math.max(14, h * 0.1)}px "Barlow Condensed", Barlow, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('SLIDES · PATROCINADOR FICTÍCIO', w / 2, h / 2);
    ctx.textAlign = 'left';
    return;
  }
  if (resolved.graphicsOnly) {
    ctx.fillStyle = '#0a1712';
    ctx.fillRect(0, 0, w, h);
  } else {
    renderCamera(ctx, resolved.camera, resolved.snapshot, { mode: resolved.mode, recording: false });
  }
  if (switcher.dsk || resolved.graphicsOnly) {
    graphics.render(ctx, resolved.snapshot, w, h, {
      replayLabel: resolved.mode !== 'LIVE' ? `REPLAY ${resolved.mode}` : null
    });
  }
}

function renderAll() {
  for (const tile of $('multiview').children) {
    const ctx = fit(tile.querySelector('canvas'));
    renderSource(ctx, tile.dataset.source);
    tile.classList.toggle('preview', switcher.preview === tile.dataset.source);
  }
  const programCtx = fit($('programCanvas'));
  renderSource(programCtx, switcher.program);
  const destCtx = fit($('destCanvas'));
  const w = destCtx.canvas.width;
  const h = destCtx.canvas.height;
  if (streaming.isDelivering) {
    destCtx.clearRect(0, 0, w, h);
    destCtx.drawImage($('programCanvas'), 0, 0, w, h);
  } else {
    destCtx.fillStyle = '#050807';
    destCtx.fillRect(0, 0, w, h);
    destCtx.fillStyle = streaming.lastError ? '#ec3b32' : '#8d96a3';
    destCtx.font = '700 15px "Barlow Condensed", Barlow, sans-serif';
    destCtx.textAlign = 'center';
    destCtx.fillText(streaming.lastError ? `SEM SINAL · ${streaming.lastError.toUpperCase()}` : 'DESTINO OFFLINE', w / 2, h / 2);
    destCtx.textAlign = 'left';
  }
}

function updateHud() {
  const snapshot = buffer.get(match.tick) || match.snapshot();
  const meta = readMeta(snapshot);
  $('scoreBlue').textContent = String(meta.scoreBlue);
  $('scoreOrange').textContent = String(meta.scoreOrange);
  $('clock').textContent = formatTimecode(meta.clockMs);
  $('tickInfo').textContent = `tick ${match.tick}`;
  $('switcherState').textContent = `PV ${switcher.preview} / PG ${switcher.program}`;
  $('switcherLog').textContent = switcher.log.slice(-2).map((e) => `${e.kind}→${e.to || (e.on ? 'ON' : 'OFF')}`).join(' · ') || '—';
  $('mixBar').style.width = `${Math.round(switcher.mixProgress * 100)}%`;
  for (const button of $('sources').children) button.classList.toggle('active', button.dataset.source === switcher.preview);
  $('gcState').textContent = graphics.mode.toUpperCase();
  $('gcHint').textContent = graphics.mode === 'manual'
    ? 'Manual: o placar NÃO acompanha o gol sozinho.'
    : 'Automático: os eventos atualizam placar e lower third.';
  $('audioState').textContent = `master ${Math.round(audio.master * 100)}% · clip ${audio.clipCount}`;
  for (const id of CHANNELS) {
    const meter = document.querySelector(`[data-meter="${id}"]`);
    if (meter) meter.firstElementChild.style.width = `${Math.round(audio.channels[id].meter * 100)}%`;
  }
  $('streamState').textContent = streaming.state.toUpperCase();
  $('destTag').textContent = `DESTINO SIMULADO · ${streaming.state.toUpperCase()}`;
  $('destLabel').textContent = streaming.isDelivering
    ? `${streaming.config.destination} · ${streaming.config.resolution} @ ${streaming.config.fps}fps`
    : (streaming.lastError || 'Nenhum sinal enviado');
  $('streamStats').textContent = `${streaming.stats.framesSent} frames · ${streaming.stats.droppedFrames} descartados`;
  $('programLabel').textContent = switcher.program;
  $('statusText').textContent = statusMessage;
  $('perfText').textContent = `${fps} fps · ${match.bus.events.length} eventos · GC ${graphics.score.blue}:${graphics.score.orange}`;
}

let last = performance.now();
let accumulator = 0;
function frame(now) {
  const dt = Math.min(100, now - last);
  last = now;
  frames += 1;
  if (now - fpsAt >= 1000) { fps = Math.round(frames * 1000 / (now - fpsAt)); frames = 0; fpsAt = now; }
  accumulator += dt;
  let guard = 0;
  while (accumulator >= TICK_MS && guard < 8) {
    match.step();
    buffer.push(match.tick, match.snapshot());
    accumulator -= TICK_MS;
    guard += 1;
  }
  engine.step(dt);
  switcher.step(dt);
  graphics.syncFromMatch(match);
  graphics.step(dt);
  audio.step(dt, { outputSource: switcher.program });
  streaming.step(dt);
  renderAll();
  if (now - lastHudAt > 120) { updateHud(); lastHudAt = now; }
  requestAnimationFrame(frame);
}

function prepareGoal(id) {
  const goal = match.bus.latest('GOAL', 1)[0];
  if (!goal) { statusMessage = 'Ainda não há gol para preparar.'; return; }
  engine.prepareGoal(id, goal);
  statusMessage = `Gol preparado no replay ${id}`;
}

function wire() {
  $('scenario').addEventListener('change', (e) => { scenario = e.target.value; bootstrap(); });
  $('btnCut').addEventListener('click', () => { switcher.cut(); audio.onDirector(); statusMessage = `CUT para ${switcher.program}`; });
  $('btnMix').addEventListener('click', () => { switcher.mix(600); audio.onDirector(); statusMessage = `MIX para ${switcher.program}`; });
  $('btnDsk').addEventListener('click', () => { switcher.toggleDsk(); statusMessage = `DSK ${switcher.dsk ? 'ligado' : 'desligado'}`; });
  $('btnFtb').addEventListener('click', () => { switcher.toggleFtb(); statusMessage = `FTB ${switcher.ftb ? 'ligado' : 'desligado'}`; });
  $('btnPrepA').addEventListener('click', () => prepareGoal('A'));
  $('btnPrepB').addEventListener('click', () => prepareGoal('B'));
  $('btnSlow').addEventListener('click', () => { engine.setSpeed(engine.selected, 0.5); statusMessage = 'Replay a 50%.'; });
  $('btnPlayReplay').addEventListener('click', () => {
    const id = engine.selected;
    if (engine.get(id).mode !== 'event') prepareGoal(id);
    engine.play(id);
    switcher.select(`replay-${id.toLowerCase()}`);
    switcher.cut();
    audio.onDirector();
    statusMessage = `Replay ${id} no ar pelo switcher.`;
  });

  const sendDirector = () => {
    const result = engine.command($('directorInput').value);
    $('directorReply').textContent = result.reply;
    audio.onDirector();
    statusMessage = `Diretor: ${result.reply}`;
    $('directorInput').value = '';
  };
  $('btnDirector').addEventListener('click', sendDirector);
  $('directorInput').addEventListener('keydown', (e) => { if (e.key === 'Enter') sendDirector(); });
  $('btnMarkIn').addEventListener('click', () => { engine.markIn(engine.selected, engine.tickFor()); statusMessage = 'IN marcado.'; });
  $('btnMarkOut').addEventListener('click', () => { engine.markOut(engine.selected, engine.tickFor()); statusMessage = 'OUT marcado.'; });
  $('btnSaveEvent').addEventListener('click', () => {
    const event = engine.createEvent(engine.selected, 'Lance de produção');
    statusMessage = event ? `Lance salvo: ${event.id}` : 'Marque IN e OUT antes de salvar.';
  });
  $('btnFrameBack').addEventListener('click', () => engine.frameStep(engine.selected, -1));
  $('btnFrameFwd').addEventListener('click', () => engine.frameStep(engine.selected, 1));
  $('btnCam2').addEventListener('click', () => { engine.setCamera(engine.selected, 'cam-2'); statusMessage = 'Câmera 2 no replay.'; });
  $('btnCam3').addEventListener('click', () => { engine.setCamera(engine.selected, 'cam-3'); statusMessage = 'Câmera 3 no replay.'; });
  $('btnLast10').addEventListener('click', () => {
    const live = match.tick;
    engine.markIn(engine.selected, Math.max(buffer.oldestTick ?? 0, live - 10 * TICK_RATE));
    engine.markOut(engine.selected, live);
    const event = engine.createEvent(engine.selected, 'Últimos 10s');
    statusMessage = event ? `Últimos 10s salvos: ${event.id}` : 'Não foi possível salvar o lance.';
  });

  $('gcMode').addEventListener('change', (e) => graphics.setMode(e.target.value));
  document.querySelectorAll('[data-gc]').forEach((button) => {
    button.addEventListener('click', () => {
      const [team, delta] = button.dataset.gc.split(':');
      graphics.updateScore(team, Number(delta));
      statusMessage = `GC manual: ${team} ${delta}`;
    });
  });
  $('btnGcShow').addEventListener('click', () => graphics.setLowerThird($('gcTitle').value, $('gcSubtitle').value));
  $('btnGcHide').addEventListener('click', () => graphics.hideLowerThird());
  $('masterGain').addEventListener('input', (e) => audio.setMaster(Number(e.target.value)));
  document.querySelectorAll('[data-mute]').forEach((button) => {
    button.addEventListener('click', () => audio.toggleMute(button.dataset.mute));
  });
  $('streamResolution').addEventListener('change', (e) => streaming.setConfig('resolution', e.target.value));
  $('streamFps').addEventListener('change', (e) => streaming.setConfig('fps', Number(e.target.value)));
  $('streamBitrate').addEventListener('change', (e) => streaming.setConfig('bitrate', Number(e.target.value)));
  $('btnStreamStart').addEventListener('click', () => { streaming.start(); statusMessage = 'Transmissão simulada iniciada.'; });
  $('btnStreamStop').addEventListener('click', () => { streaming.stop(); statusMessage = 'Transmissão simulada encerrada.'; });
  document.querySelectorAll('[data-fault]').forEach((button) => {
    button.addEventListener('click', () => {
      streaming.injectFault(button.dataset.fault);
      statusMessage = `Falha injetada: ${button.dataset.fault}`;
    });
  });
  $('btnRecover').addEventListener('click', () => { streaming.recover(); statusMessage = 'Transmissão recuperada.'; });
  $('btnEvaluate').addEventListener('click', () => {
    const result = evaluateLevel(Number($('levelSelect').value), {
      actions: engine.actions, bus: match.bus, engine,
      production: {
        switcher: switcher.actions,
        graphics: graphics.actions,
        audio: audio.actions,
        streaming: streaming.actions
      }
    });
    const progress = recordResult(result.levelId, result);
    $('evalResult').textContent = `Nota ${result.score}/100 · ${result.passed ? 'APROVADO' : 'EM TREINO'}\n`
      + result.checks.map((c) => `${c.ok ? '✓' : '✗'} ${c.label}`).join('\n')
      + (result.tips.length ? `\nDicas: ${result.tips.join(' ')}` : '');
    statusMessage = `Avaliação: ${result.score}/100 · liberados: ${progress.unlocked.join(', ')}`;
  });
}

buildTiles();
buildSourceButtons();
buildFaders();
bootstrap();
wire();
updateHud();
requestAnimationFrame(frame);

window.OnAirProduction = {
  get match() { return match; },
  get buffer() { return buffer; },
  get engine() { return engine; },
  get switcher() { return switcher; },
  get graphics() { return graphics; },
  get audio() { return audio; },
  get streaming() { return streaming; },
  prepareGoal,
  restart: bootstrap
};
