// Demonstração local do motor esportivo da PR #33. Montável sem login, sem
// carreira e sem alterar index.html/app.js: basta um host no DOM e o document
// injetado. Todo o estado vem de uma única ponte (`sports-engine-bridge.js`).

import {
  SPORTS_ENGINE_CONTRACT,
  DEMO_LABEL,
  TICK_MS,
  CAMERA_IDS,
  createMatchBridge,
  tickBridge,
  bridgeStatus,
  cameraFrame,
  listCameras,
  markIn,
  markOut,
  prepareReplay,
  playReplay,
  putReplayOnAir,
  returnLive,
  createPlaylistEvent,
  setLowerThird,
  toggleLowerThird,
  injectFault,
  recoverFault,
  subscribe
} from '../data/sports-engine-bridge.js';

export const SPORTS_DEMO_CONTRACT = 'onair.sports.demo/1';
export const SPORTS_DEMO_LABEL = DEMO_LABEL;

const CSS = `
.os{--os-bg:#0d1216;--os-panel:#151c22;--os-line:#28343c;--os-ink:#e9ecf1;
  --os-dim:#8d96a3;--os-amber:#ffb21e;--os-blue:#3aa9ff;--os-red:#ec3b32;
  box-sizing:border-box;width:100%;max-width:1180px;margin:0 auto;padding:12px;
  color:var(--os-ink);background:var(--os-bg);font:14px/1.4 Barlow,system-ui,sans-serif;
  border:1px solid var(--os-line);border-radius:10px}
.os *{box-sizing:border-box}
.os-head{display:flex;flex-wrap:wrap;gap:8px 14px;align-items:center;
  padding:8px 10px;background:var(--os-panel);border:1px solid var(--os-line);
  border-radius:8px;margin-bottom:10px}
.os-head [data-osd="label"]{flex:1 1 320px;font-weight:700;color:var(--os-amber)}
.os-chip{padding:2px 8px;border:1px solid var(--os-line);border-radius:99px;
  color:var(--os-dim);font-variant-numeric:tabular-nums}
.os-chip b{color:var(--os-ink)}
.os-main{display:grid;grid-template-columns:minmax(0,2fr) minmax(220px,1fr);gap:10px}
.os-screens{display:grid;grid-template-columns:1fr 1fr;gap:8px;min-width:0}
.os-screen{position:relative;min-width:0;background:#050809;border:1px solid var(--os-line);border-radius:6px;overflow:hidden}
.os-screen canvas{display:block;width:100%;height:auto;aspect-ratio:16/9;background:#0a1116}
.os-tally{position:absolute;left:6px;bottom:6px;padding:2px 7px;font-size:11px;
  font-weight:700;letter-spacing:.06em;background:#171a1fee;color:var(--os-dim);border-radius:3px}
.os-screen--program .os-tally{color:var(--os-red)}
.os-gc{position:absolute;left:8px;bottom:34px;right:8px;padding:6px 9px;
  background:#171a1ff0;border-left:3px solid var(--os-amber);font-size:12px}
.os-gc[hidden]{display:none}
.os-controls{background:var(--os-panel);border:1px solid var(--os-line);border-radius:6px;padding:8px;
  display:flex;flex-direction:column;gap:6px}
.os-group{display:flex;flex-wrap:wrap;gap:5px;align-items:center}
.os-group>legend{font-size:10px;letter-spacing:.08em;color:var(--os-dim);padding:0 4px}
.os-fieldset{border:1px solid var(--os-line);border-radius:5px;padding:6px;margin:0}
.os button,.os select{font:600 12px Barlow,system-ui,sans-serif;color:var(--os-ink);
  background:#202a32;border:1px solid var(--os-line);border-radius:4px;padding:5px 8px;cursor:pointer}
.os button:hover,.os select:hover{border-color:var(--os-amber)}
.os button[data-on="true"]{background:#5a4310;border-color:var(--os-amber);color:#fff}
.os button[data-osd="fault"]{background:#4a1f1d;border-color:#7a302b}
.os button[data-osd="recover"]{background:#173a2c;border-color:#2a6a50}
.os-status{font-size:11px;color:var(--os-dim);font-variant-numeric:tabular-nums;
  border-top:1px solid var(--os-line);padding-top:6px;word-break:break-word}
.os-status b{color:var(--os-amber)}
.os-grid{margin-top:10px}
.os-grid h3{font-size:11px;letter-spacing:.1em;color:var(--os-dim);margin:0 0 6px}
.os-tiles{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px}
.os-tile{padding:0;margin:0;background:#0a1014;border:1px solid var(--os-line);
  border-radius:5px;overflow:hidden;color:var(--os-dim);text-align:left}
.os-tile canvas{display:block;width:100%;height:auto;aspect-ratio:16/9}
.os-tile span{display:block;padding:3px 6px;font-size:10px;font-weight:700}
.os-tile[data-selected="true"]{border-color:var(--os-amber)}
.os-tile[data-selected="true"] span{color:var(--os-amber)}
.os-playlist{margin-top:8px;background:var(--os-panel);border:1px solid var(--os-line);
  border-radius:5px;padding:6px;max-height:96px;overflow:auto}
.os-playlist ul{list-style:none;margin:4px 0 0;padding:0;display:flex;flex-wrap:wrap;gap:4px}
.os-playlist li{font-size:11px;padding:2px 7px;border:1px solid var(--os-line);border-radius:99px}
.os-grid[hidden]{display:none}
@media(max-width:720px){.os{padding:8px}.os-main{grid-template-columns:1fr}
  .os-screens{grid-template-columns:1fr}.os-tiles{grid-template-columns:repeat(2,minmax(0,1fr))}}
`;

function el(doc, tag, attrs = {}, text = '') {
  const node = doc.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (value === undefined || value === null) continue;
    node.setAttribute(key, String(value));
  }
  if (text) node.textContent = String(text);
  return node;
}

function button(doc, id, label, onClick) {
  const node = el(doc, 'button', { 'data-osd': id, type: 'button' }, label);
  node.addEventListener('click', onClick);
  return node;
}

function canvas(doc, id, width, height, extra = {}) {
  return el(doc, 'canvas', {
    'data-osd': id, width, height, ...extra
  });
}

function ctx2d(node) {
  return node && typeof node.getContext === 'function' ? node.getContext('2d') : null;
}

export function mountSportsDemo({
  doc = globalThis.document,
  win = globalThis.window,
  host = null,
  seed = 'demo-local',
  phaseId = 'demo-local',
  sport = 'futebol',
  scenario = undefined
} = {}) {
  if (!doc || typeof doc.createElement !== 'function') throw new TypeError('document injetado inválido');
  if (!host || typeof host.appendChild !== 'function') throw new TypeError('host inválido');

  const bridge = createMatchBridge({ seed, phaseId, sport, ...(scenario ? { scenario } : {}) });
  const cameras = listCameras();
  const statusChanges = [];
  const unsubscribe = subscribe(bridge, (event) => {
    if (event.type === 'GOAL' || event.type === 'MANUAL') statusChanges.push(event.id);
  });

  if (typeof host.replaceChildren === 'function') host.replaceChildren();
  else host.textContent = '';

  const style = el(doc, 'style', { 'data-osd': 'style' }, CSS);
  host.appendChild(style);

  const root = el(doc, 'section', {
    class: 'os', 'data-osd': 'root', 'data-contract': SPORTS_DEMO_CONTRACT,
    'data-bridge': SPORTS_ENGINE_CONTRACT, 'data-seed': seed
  });
  host.appendChild(root);

  const head = el(doc, 'header', { class: 'os-head' });
  const label = el(doc, 'span', { 'data-osd': 'label' }, DEMO_LABEL);
  const clock = el(doc, 'span', { class: 'os-chip', 'data-osd': 'clock' }, '00:00:00:00');
  const score = el(doc, 'span', { class: 'os-chip', 'data-osd': 'score' }, 'AZUL 0 × 0 LARANJA');
  const streamChip = el(doc, 'span', { class: 'os-chip', 'data-osd': 'stream' }, 'LIVE');
  head.append(label, clock, score, streamChip);
  root.appendChild(head);

  const main = el(doc, 'div', { class: 'os-main' });
  const screens = el(doc, 'div', { class: 'os-screens' });
  const programWrap = el(doc, 'div', { class: 'os-screen os-screen--program' });
  const programCanvas = canvas(doc, 'program', 640, 360);
  const programName = el(doc, 'span', { 'data-osd': 'program-name' }, 'CAM 1');
  const programTally = el(doc, 'div', { class: 'os-tally' });
  programTally.append(documentText(doc, 'PROGRAM · '), programName);
  const gcText = el(doc, 'div', { class: 'os-gc', 'data-osd': 'gc-text' });
  gcText.hidden = true;
  programWrap.append(programCanvas, programTally, gcText);

  const previewWrap = el(doc, 'div', { class: 'os-screen os-screen--preview' });
  const previewCanvas = canvas(doc, 'preview', 480, 270);
  const previewName = el(doc, 'span', { 'data-osd': 'preview-name' }, 'CAM 1');
  const previewTally = el(doc, 'div', { class: 'os-tally' });
  previewTally.append(documentText(doc, 'PREVIEW · '), previewName);
  previewWrap.append(previewCanvas, previewTally);
  screens.append(programWrap, previewWrap);
  main.appendChild(screens);

  const controls = el(doc, 'div', { class: 'os-controls' });
  const switchGroup = el(doc, 'div', { class: 'os-group' });
  switchGroup.append(
    button(doc, 'cut', 'CORTAR', () => cut()),
    button(doc, 'multiview', 'MULTIVIEW', () => toggleMultiview()),
    button(doc, 'gc', 'GC', () => toggleGc())
  );
  controls.appendChild(switchGroup);

  const fsPlay = el(doc, 'fieldset', { class: 'os-fieldset' });
  fsPlay.appendChild(el(doc, 'legend', {}, 'REPLAY'));
  const playRow = el(doc, 'div', { class: 'os-group' });
  const playerSelect = el(doc, 'select', { 'data-osd': 'player' });
  for (const id of ['A', 'B']) playerSelect.appendChild(el(doc, 'option', { value: id }, `Player ${id}`));
  const speedSelect = el(doc, 'select', { 'data-osd': 'speed' });
  for (const value of ['0.25', '0.5', '0.75', '1', '1.5', '2']) {
    speedSelect.appendChild(el(doc, 'option', { value }, `${value}x`));
  }
  speedSelect.value = '1';
  playRow.append(
    playerSelect,
    button(doc, 'mark-in', 'IN', () => act(() => markIn(bridge, { playerId: playerSelect.value }))),
    button(doc, 'mark-out', 'OUT', () => act(() => markOut(bridge, { playerId: playerSelect.value }))),
    button(doc, 'prepare', 'PREPARAR', () => act(() => prepareReplay(bridge, {
      playerId: playerSelect.value, cameraId: bridge.replay.get(playerSelect.value).cameraId
    }))),
    button(doc, 'play', 'PLAY', () => act(() => playReplay(bridge, {
      playerId: playerSelect.value,
      speed: Number(speedSelect.value),
      cameraId: bridge.replay.get(playerSelect.value).cameraId,
      onAir: true
    }))),
    button(doc, 'put-air', 'NO AR', () => act(() => putReplayOnAir(bridge, playerSelect.value))),
    button(doc, 'return-live', 'VOLTAR AO VIVO', () => act(() => returnLive(bridge)))
  );
  fsPlay.appendChild(playRow);
  const speedRow = el(doc, 'div', { class: 'os-group' });
  speedRow.append(documentText(doc, 'Velocidade '), speedSelect,
    button(doc, 'save', 'SALVAR NA PLAYLIST', () => savePlaylist()));
  fsPlay.appendChild(speedRow);
  controls.appendChild(fsPlay);

  const fsStream = el(doc, 'fieldset', { class: 'os-fieldset' });
  fsStream.appendChild(el(doc, 'legend', {}, 'TRANSMISSÃO SIMULADA'));
  const streamRow = el(doc, 'div', { class: 'os-group' });
  streamRow.append(
    button(doc, 'fault', 'INJETAR FALHA', () => act(() => injectFault(bridge, 'internet'))),
    button(doc, 'recover', 'RECUPERAR', () => act(() => recoverFault(bridge)))
  );
  fsStream.appendChild(streamRow);
  controls.appendChild(fsStream);

  const status = el(doc, 'div', { class: 'os-status', 'data-osd': 'status' }, '');
  controls.appendChild(status);
  main.appendChild(controls);
  root.appendChild(main);

  const grid = el(doc, 'div', { class: 'os-grid', 'data-osd': 'multiview-grid' });
  grid.appendChild(el(doc, 'h3', {}, 'MULTIVIEW · 8 FONTES SINCRONIZADAS'));
  const tilesWrap = el(doc, 'div', { class: 'os-tiles' });
  const tiles = new Map();
  for (const camera of cameras) {
    const tile = el(doc, 'button', {
      type: 'button', class: 'os-tile', 'data-osd': 'cam-select',
      'data-cam': camera.id, 'data-selected': String(camera.id === bridge.switcher.preview),
      title: camera.description
    });
    const tileCanvas = canvas(doc, 'cam-canvas', 240, 135, { 'data-cam': camera.id });
    const caption = el(doc, 'span', {}, `${camera.label} · ${camera.name}`);
    tile.append(tileCanvas, caption);
    tile.addEventListener('click', () => selectCamera(camera.id));
    tilesWrap.appendChild(tile);
    tiles.set(camera.id, { tile, canvas: tileCanvas, ctx: ctx2d(tileCanvas) });
  }
  grid.appendChild(tilesWrap);
  root.appendChild(grid);

  const playlist = el(doc, 'div', { class: 'os-playlist', 'data-osd': 'playlist' });
  playlist.appendChild(el(doc, 'span', {}, 'PLAYLIST LOCAL · '));
  const playlistList = el(doc, 'ul', { 'data-osd': 'playlist-items' });
  playlist.appendChild(playlistList);
  root.appendChild(playlist);

  const programCtx = ctx2d(programCanvas);
  const previewCtx = ctx2d(previewCanvas);
  let previewCamera = bridge.switcher.preview;
  let frameCount = 0;
  let rafId = null;
  let timerId = null;
  let lastTime = null;
  let stopped = false;
  let paused = false;

  function pause() { paused = true; return handle; }
  function resume() { paused = false; lastTime = null; return handle; }

  function documentText(parentDoc, value) { return parentDoc.createTextNode(value); }

  function selectCamera(id) {
    if (!CAMERA_IDS.includes(id)) return false;
    if (!bridge.switcher.select(id)) return false;
    previewCamera = id;
    for (const [cameraId, entry] of tiles) {
      entry.tile.setAttribute('data-selected', String(cameraId === id));
    }
    previewName.textContent = cameras.find((camera) => camera.id === id)?.label || id;
    render();
    return true;
  }

  function cut() {
    const ok = bridge.switcher.cut();
    programName.textContent = bridge.switcher.program.toUpperCase();
    render();
    return ok;
  }

  function toggleMultiview() {
    grid.hidden = !grid.hidden;
    return !grid.hidden;
  }

  function act(fn) {
    const result = fn();
    render();
    return result;
  }

  function toggleGc() {
    const state = toggleLowerThird(bridge);
    gcText.hidden = !state.visible;
    gcText.textContent = `${state.title}${state.subtitle ? ` · ${state.subtitle}` : ''}`;
    render();
    return state;
  }

  function savePlaylist() {
    const event = createPlaylistEvent(bridge, {
      playerId: playerSelect.value,
      name: `Lance ${playerSelect.value} · ${bridge.match.tick}`,
      notes: 'playlist local da demonstração'
    });
    if (!event) return null;
    const item = el(doc, 'li', { 'data-osd': 'playlist-item', 'data-event': event.id },
      `${event.type} · ${event.inTick}–${event.outTick}`);
    playlistList.appendChild(item);
    render();
    return { ...event };
  }

  function render() {
    if (programCtx) {
      const frame = cameraFrame(bridge, bridge.replay.outputSource === 'live'
        ? (String(bridge.switcher.program).startsWith('cam-') ? bridge.switcher.program : 'cam-1')
        : bridge.replay.outputCamera, { width: 640, height: 360 });
      frame.render(programCtx);
      bridge.graphics.render(programCtx, frame.snapshot, 640, 360, {
        replayLabel: frame.replay ? `REPLAY ${bridge.replay.outputSource}` : ''
      });
    }
    if (previewCtx) {
      const frame = cameraFrame(bridge, previewCamera, { width: 480, height: 270 });
      frame.render(previewCtx);
    }
    frameCount += 1;
    if ((frameCount === 1 || frameCount % 3 === 0) && !grid.hidden) {
      for (const [cameraId, entry] of tiles) {
        if (!entry.ctx) continue;
        const frame = cameraFrame(bridge, cameraId, { width: 240, height: 135 });
        frame.render(entry.ctx);
      }
    }
    const s = bridgeStatus(bridge);
    clock.textContent = s.timecode;
    score.textContent = `AZUL ${s.score.blue} × ${s.score.orange} LARANJA`;
    streamChip.textContent = s.streaming.isDelivering ? 'LIVE · SIMULADO' : `STREAM ${s.streaming.state.toUpperCase()}`;
    streamChip.setAttribute('data-state', s.streaming.state);
    const lt = s.graphics.lowerThird;
    gcText.hidden = !lt.visible;
    if (lt.visible) gcText.textContent = `${lt.title}${lt.subtitle ? ` · ${lt.subtitle}` : ''}`;
    const p = s.replay.players[s.replay.selected];
    status.textContent = '';
    status.appendChild(documentText(doc, `tick ${s.tick} · ${s.state} · PGM ${s.program} · PVW ${s.preview} · `));
    const strong = el(doc, 'b', {}, `P${s.replay.selected} ${p.mode} ${p.cameraId} ${p.speed}x IN ${p.inTick ?? '—'} OUT ${p.outTick ?? '—'}`);
    status.appendChild(strong);
    status.appendChild(documentText(doc, ` · eventos ${s.events} · GC ${s.graphics.lowerThird.visible ? 'ON' : 'OFF'} · falhas ${Object.values(s.streaming.faults).filter(Boolean).length}`));
  }

  function loop(now) {
    if (stopped) return;
    const dt = lastTime === null ? TICK_MS : Math.max(0, Math.min(now - lastTime, TICK_MS * 8));
    lastTime = now;
    if (!paused) {
      tickBridge(bridge, dt);
      render();
    }
    if (typeof win.requestAnimationFrame === 'function') rafId = win.requestAnimationFrame(loop);
    else timerId = win.setTimeout(() => loop((win.performance?.now?.() ?? Date.now()) + TICK_MS), TICK_MS);
  }

  const handle = {
    contract: SPORTS_DEMO_CONTRACT,
    bridgeContract: SPORTS_ENGINE_CONTRACT,
    label: DEMO_LABEL,
    bridge,
    eventsSeen: () => statusChanges.slice(),
    root,
    programCanvas,
    previewCanvas,
    tiles,
    selectCamera,
    cut,
    toggleMultiview,
    toggleGc,
    savePlaylist,
    render,
    pause,
    resume,
    status: () => bridgeStatus(bridge),
    tick: (dt = TICK_MS) => { tickBridge(bridge, dt); render(); return bridgeStatus(bridge); },
    start: () => {
      if (stopped || rafId !== null || timerId !== null) return handle;
      if (typeof win.requestAnimationFrame === 'function') rafId = win.requestAnimationFrame(loop);
      else timerId = win.setTimeout(() => loop((win.performance?.now?.() ?? Date.now()) + TICK_MS), TICK_MS);
      return handle;
    },
    destroy: () => {
      stopped = true;
      if (rafId !== null && typeof win.cancelAnimationFrame === 'function') win.cancelAnimationFrame(rafId);
      if (timerId !== null && typeof win.clearTimeout === 'function') win.clearTimeout(timerId);
      rafId = null; timerId = null;
      unsubscribe();
      if (root.parentNode) root.parentNode.removeChild(root);
      if (style.parentNode) style.parentNode.removeChild(style);
    }
  };

  render();
  if (win) win.__sportsDemo = handle;
  handle.start();
  return handle;
}
