// Integrações externas em modo MOCK: nenhum socket, nenhum destino real.
// Os adaptadores são desativados por padrão e exigem conexão explícita.

import { TICK_MS, TICK_RATE, SNAPSHOT_STRIDE, DEFAULT_SEED } from '../core/constants.js';
import { Match, readMeta } from '../world/match.js';
import { SnapshotRingBuffer } from '../recording/ring-buffer.js';
import { CAMERAS, getCamera } from '../cameras/cameras.js';
import { renderCamera, formatTimecode } from '../cameras/renderer.js';
import { ReplayEngine } from '../replay/replay-engine.js';
import { Switcher, buildSources } from '../production/switcher.js';
import { GraphicsEngine } from '../production/graphics.js';
import { StreamingStation } from '../production/streaming.js';
import { VmixMock, ObsMock } from '../integrations/adapters.js';
import { ACTIONS, applyAction } from '../integrations/contracts.js';

const $ = (id) => document.getElementById(id);
const CAMERAS_LIST = ['cam-1', 'cam-2', 'cam-3', 'cam-4'];
let match;
let buffer;
let engine;
let switcher;
let graphics;
let streaming;
let vmix;
let obs;
let recording = false;
let statusMessage = 'Adaptadores desativados por padrão: conexão explícita obrigatória.';

const session = {
  get match() { return match; },
  get buffer() { return buffer; },
  get engine() { return engine; },
  get switcher() { return switcher; },
  get graphics() { return graphics; },
  get streaming() { return streaming; }
};

function vmixHandler(command, args) {
  switch (command) {
    case 'GetInputs': return { ok: true, data: switcher.sources.map((s) => s.label) };
    case 'PreviewInput':
    case 'ActiveInput': {
      const input = String(args.input || 'cam-1');
      const id = CAMERAS_LIST.includes(input) ? input : 'cam-1';
      switcher.select(id);
      if (command === 'ActiveInput') switcher.cut();
      return { ok: true, data: id };
    }
    case 'StartReplay': return applyAction('ReplayPlay', session, { player: args.player || engine.selected });
    case 'StopReplay': return applyAction('ReplayStop', session, { player: args.player || engine.selected });
    case 'ReplayMarkIn': return applyAction('MarkIn', session, { tick: args.tick ?? engine.tickFor() });
    case 'ReplayMarkOut': return applyAction('MarkOut', session, { tick: args.tick ?? engine.tickFor() });
    case 'SetReplaySpeed': return applyAction('ReplaySpeed', session, { speed: Number(args.speed) || 0.5 });
    case 'GetReplayEvents': return { ok: true, data: match.bus.latest(null, 10).map((e) => ({ type: e.type, tick: e.tick })) };
    default: return { ok: false, error: 'comando não tratado' };
  }
}

function obsHandler(command, args) {
  switch (command) {
    case 'GetSceneList': return { ok: true, data: ['CAM 1', 'CAM 2', 'CAM 3', 'CAM 4', 'REPLAY A', 'PROGRAMA'] };
    case 'SetCurrentScene': {
      const matchCam = String(args.scene).match(/(\d)/);
      const id = matchCam ? `cam-${matchCam[1]}` : 'cam-1';
      switcher.select(id);
      return { ok: true, data: id };
    }
    case 'StartRecording': recording = true; return { ok: true, data: 'recording' };
    case 'StopRecording': recording = false; return { ok: true, data: 'stopped' };
    case 'StartStreaming': streaming.start(); return { ok: true, data: 'live' };
    case 'StopStreaming': streaming.stop(); return { ok: true, data: 'offline' };
    case 'GetReplayBufferStatus': return { ok: true, data: { frames: buffer.count, seconds: Number(buffer.stats().seconds.toFixed(2)) } };
    default: return { ok: false, error: 'comando não tratado' };
  }
}

function bootstrap() {
  match = new Match({ seed: DEFAULT_SEED, scenario: 'long-goal', matchId: `integracoes-${DEFAULT_SEED}` });
  buffer = new SnapshotRingBuffer({ stride: SNAPSHOT_STRIDE, seconds: 60, tickRate: TICK_RATE });
  buffer.push(match.tick, match.snapshot());
  engine = new ReplayEngine({ match, buffer, bus: match.bus });
  switcher = new Switcher(buildSources());
  graphics = new GraphicsEngine();
  streaming = new StreamingStation();
  recording = false;
  vmix = new VmixMock(vmixHandler);
  obs = new ObsMock(obsHandler);
}

function fit(canvas) {
  const w = Math.max(1, canvas.clientWidth | 0);
  const h = Math.max(1, canvas.clientHeight | 0);
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  return canvas.getContext('2d');
}

function buildSessionGrid() {
  const grid = $('sessionGrid');
  grid.innerHTML = '';
  for (const camera of CAMERAS) {
    const tile = document.createElement('div');
    tile.className = 'cam';
    tile.dataset.cam = camera.id;
    tile.innerHTML = '<canvas></canvas>';
    grid.appendChild(tile);
  }
}

const VMIX_ARGS = {
  PreviewInput: { input: 'cam-3' }, ActiveInput: { input: 'cam-3' },
  SetReplaySpeed: { speed: 0.5 }, StartReplay: {}, StopReplay: {},
  ReplayMarkIn: {}, ReplayMarkOut: {}, GetInputs: {}, GetReplayEvents: {}
};
const OBS_ARGS = {
  SetCurrentScene: { scene: 'CAM 2' }, StartRecording: {}, StopRecording: {},
  StartStreaming: {}, StopStreaming: {}, GetSceneList: {}, GetReplayBufferStatus: {}
};
const COMMON = [
  ['CameraSelect', { cameraId: 'cam-4' }], ['MarkIn', {}], ['MarkOut', {}],
  ['ReplayPlay', {}], ['ReplayStop', {}], ['ReplayLive', {}],
  ['Jog', { delta: 1 }], ['Shuttle', { delta: 15 }], ['PlayerA', {}], ['PlayerB', {}],
  ['Cut', {}], ['Mix', {}], ['GraphicsShow', {}], ['GraphicsHide', {}]
];

function buildButtons() {
  for (const [adapter, args, box, logId] of [
    [vmix, VMIX_ARGS, $('vmixCommands'), 'vmixLog'],
    [obs, OBS_ARGS, $('obsCommands'), 'obsLog']
  ]) {
    box.innerHTML = '';
    for (const command of adapter.commands) {
      const button = document.createElement('button');
      button.textContent = command;
      button.dataset.command = command;
      button.addEventListener('click', () => {
        const result = adapter.send(command, args[command] || {});
        $(logId).textContent = `${adapter.id} · ${command} → ${JSON.stringify(result)}`;
        statusMessage = `${command}: ${result.ok ? 'executado' : result.error}`;
      });
      box.appendChild(button);
    }
  }
  const common = $('commonActions');
  common.innerHTML = '';
  for (const [action, payload] of COMMON) {
    const button = document.createElement('button');
    button.textContent = action;
    button.addEventListener('click', () => {
      const result = applyAction(action, session, payload);
      $('actionResult').textContent = JSON.stringify(result);
      statusMessage = `Ação comum: ${action}`;
    });
    common.appendChild(button);
  }
}

function wireAdapter(adapter, destId, connectId, disconnectId, stateId) {
  $(connectId).addEventListener('click', () => {
    adapter.connect($(destId).value);
    statusMessage = `${adapter.label} conectado (MOCK).`;
  });
  $(disconnectId).addEventListener('click', () => {
    adapter.disconnect();
    statusMessage = `${adapter.label} desconectado.`;
  });
  const timer = setInterval(() => {
    $(stateId).textContent = adapter.connected ? 'CONECTADO · MOCK' : 'DESCONECTADO';
    const log = adapter.status().log.slice(-3);
    const logId = adapter.id === 'vmix-mock' ? 'vmixLog' : 'obsLog';
    if (log.length) $(logId).textContent = log.map((e) => e.kind === 'command' ? `${e.command} → ${e.ok ? 'ok' : 'falha'}` : e.kind).join('\n');
  }, 300);
  window.addEventListener('beforeunload', () => clearInterval(timer));
}

function renderAll() {
  const snapshot = buffer.get(match.tick) || match.snapshot();
  for (const tile of $('sessionGrid').children) {
    renderCamera(fit(tile.querySelector('canvas')), getCamera(tile.dataset.cam), snapshot, { recording: false });
  }
}

function updateHud() {
  const meta = readMeta(buffer.get(match.tick) || match.snapshot());
  $('clock').textContent = formatTimecode(meta.clockMs);
  $('sessionInfo').textContent = `tick ${match.tick} · ${match.bus.events.length} eventos · PV ${switcher.preview} / PG ${switcher.program}`;
  $('statusText').textContent = statusMessage;
}

let last = performance.now();
let accumulator = 0;
function frame(now) {
  const dt = Math.min(100, now - last);
  last = now;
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
  graphics.step(dt);
  streaming.step(dt);
  renderAll();
  if (Math.floor(now / 200) !== Math.floor((now - dt) / 200)) updateHud();
  requestAnimationFrame(frame);
}

bootstrap();
buildSessionGrid();
buildButtons();
wireAdapter(vmix, 'vmixDest', 'vmixConnect', 'vmixDisconnect', 'vmixState');
wireAdapter(obs, 'obsDest', 'obsConnect', 'obsDisconnect', 'obsState');
updateHud();
requestAnimationFrame(frame);

window.OnAirIntegrations = {
  get match() { return match; },
  get buffer() { return buffer; },
  get engine() { return engine; },
  get switcher() { return switcher; },
  get streaming() { return streaming; },
  get vmix() { return vmix; },
  get obs() { return obs; },
  session, ACTIONS, applyAction,
  recording: () => recording
};
