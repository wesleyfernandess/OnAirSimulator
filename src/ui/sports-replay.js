// Self-contained replay panel. Injects its own DOM and CSS; index.html is untouched.
// All visible prose comes from data keys in ../data/sports-engine-texts.js.

import { TICK_MS, SPEEDS } from '../data/sports-engine-constants.js';
import { Match, readMeta } from '../data/sports-engine-match.js';
import { SnapshotRingBuffer } from '../data/sports-engine-buffer.js';
import { ReplayEngine } from '../data/sports-engine-replay.js';
import { CAMERAS, getCamera } from '../data/sports-engine-cameras.js';
import {
  REPLAY_TEXTS, tReplay, txReplay, detectReplayLang, parseReplayCommand
} from '../data/sports-engine-texts.js';
import { drawReplayView, formatTimecode } from './sports-replay-canvas.js';

const CSS = `
.sr-toggle{position:fixed;right:18px;bottom:18px;z-index:9100;min-height:44px;padding:0 16px;border-radius:8px;border:1px solid #ffb21e;background:#171a1f;color:#e9ecf1;font:700 15px "Barlow Condensed",Barlow,sans-serif;box-shadow:0 8px 24px #0008}
.sr-toggle:hover{background:#20252c}
.sr-panel{position:fixed;right:18px;bottom:74px;z-index:9101;width:min(760px,calc(100vw - 36px));max-height:calc(100vh - 100px);overflow:auto;border:1px solid #2b3139;border-radius:12px;background:#12151a;color:#e9ecf1;padding:14px;font:14px/1.4 Barlow,system-ui,sans-serif;box-shadow:0 18px 48px #000a}
.sr-panel[hidden]{display:none}
.sr-head{display:flex;align-items:center;gap:10px;margin-bottom:2px}
.sr-head h2{margin:0;font:700 21px "Barlow Condensed",Barlow,sans-serif;flex:1}
.sr-sub{color:#8d96a3;font-size:12px;margin:0 0 10px}
.sr-x{min-height:36px;padding:0 10px;border-radius:6px;border:1px solid #2b3139;background:#1e2229;color:#ffb21e;font-weight:700}
.sr-grid{display:grid;grid-template-columns:minmax(0,1fr) 260px;gap:12px}
.sr-stage{display:grid;gap:8px}
.sr-stage canvas{width:100%;height:auto;display:block;border:1px solid #2b3139;border-radius:8px;background:#0d1412}
.sr-thumbs{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}
.sr-thumbs canvas{width:100%;height:auto;border-radius:5px}
.sr-side{display:grid;gap:10px;align-content:start}
.sr-box{border:1px solid #2b3139;border-radius:8px;background:#171a1f;padding:8px}
.sr-box h3{margin:0 0 6px;font:700 15px "Barlow Condensed",Barlow,sans-serif;color:#ffb21e}
.sr-row{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:6px}
.sr-row:last-child{margin-bottom:0}
.sr-row label,.sr-field{display:grid;gap:2px;font-size:12px;color:#8d96a3;flex:1 1 110px}
.sr select,.sr input{min-height:34px;width:100%;border:1px solid #2b3139;border-radius:6px;background:#1e2229;color:#e9ecf1;padding:0 6px;font:14px Barlow,sans-serif}
.sr button.sr-btn{min-height:34px;padding:0 10px;border-radius:6px;border:1px solid #2b3139;background:#1e2229;color:#e9ecf1;font:600 13px "Barlow Condensed",Barlow,sans-serif}
.sr button.sr-btn.go{background:#ffb21e;border-color:#ffb21e;color:#231700;font-weight:700}
.sr button.sr-btn:hover{border-color:#ffb21e}
.sr-status{font-size:12px;color:#8d96a3;word-break:break-word}
.sr-reply{min-height:18px;font-size:13px;color:#ffb21e}
.sr-list{list-style:none;margin:0;padding:0;display:grid;gap:4px;max-height:150px;overflow:auto}
.sr-list li{display:flex;align-items:center;gap:6px;background:#1e2229;border-radius:5px;padding:4px 6px;font-size:12px}
.sr-list li span{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.sr-list button{min-height:26px;padding:0 7px;border:0;border-radius:4px;background:#2b3139;color:#e9ecf1}
@media(max-width:700px){.sr-grid{grid-template-columns:1fr}.sr-panel{bottom:66px;max-height:calc(100vh - 82px)}}
`;

function node(doc, tag, className, text) {
  const el = doc.createElement(tag);
  if (className) el.className = className;
  if (text != null) el.textContent = text;
  return el;
}

function option(doc, select, value, label) {
  const o = node(doc, 'option', '', label);
  o.value = value;
  select.append(o);
}

function localizedName(value, lang) {
  if (REPLAY_TEXTS[value]) return tReplay(value, null, lang);
  return txReplay(value, lang);
}

export function mountSportsReplay(options = {}) {
  const doc = options.document || globalThis.document;
  if (!doc) return null;
  const rootId = options.rootId || 'onair-sports-replay';
  const existing = doc.getElementById(rootId);
  if (existing?.__controller) return existing.__controller;

  let lang = options.lang || detectReplayLang();
  const match = new Match({ seed: options.seed, scenario: options.scenario || 'long-goal' });
  const buffer = new SnapshotRingBuffer({
    stride: match.snapshot().length,
    seconds: options.bufferSeconds || 60,
    tickRate: 30
  });
  buffer.push(match.tick, match.snapshot());
  const engine = new ReplayEngine({ match, buffer, bus: match.bus });

  let style = doc.querySelector('style[data-onair-sports-replay]');
  if (!style) {
    style = node(doc, 'style', '', CSS);
    style.dataset.onairSportsReplay = '1';
    doc.head.append(style);
  }

  const root = node(doc, 'div', 'sr-root');
  root.id = rootId;
  const toggle = node(doc, 'button', 'sr-toggle', tReplay('panel.open', null, lang));
  toggle.type = 'button';
  const panel = node(doc, 'section', 'sr-panel');
  panel.hidden = true;
  doc.body.append(toggle, panel, root);

  const controller = { match, buffer, engine, root, panel, toggle, destroy: () => {}, rebuild: () => {} };
  root.__controller = controller;
  let ui = {};
  let raf = 0;
  let last = 0;
  let accumulator = 0;

  const applyLang = () => {
    lang = detectReplayLang();
    toggle.textContent = tReplay('panel.open', null, lang);
    build();
    refresh();
  };

  function build() {
    panel.replaceChildren();
    const head = node(doc, 'div', 'sr-head');
    head.append(node(doc, 'h2', '', tReplay('panel.title', null, lang)));
    const close = node(doc, 'button', 'sr-x', tReplay('panel.close', null, lang));
    close.type = 'button';
    close.addEventListener('click', () => { panel.hidden = true; });
    head.append(close);
    panel.append(head, node(doc, 'p', 'sr-sub', tReplay('panel.subtitle', null, lang)));

    const grid = node(doc, 'div', 'sr-grid');
    const stage = node(doc, 'div', 'sr-stage');
    const program = node(doc, 'canvas');
    program.width = 640; program.height = 320;
    const thumbs = node(doc, 'div', 'sr-thumbs');
    ui.thumbCanvases = CAMERAS.slice(0, 4).map(() => {
      const c = node(doc, 'canvas');
      c.width = 320; c.height = 180;
      thumbs.append(c);
      return c;
    });
    stage.append(program, thumbs);
    const side = node(doc, 'div', 'sr-side');

    const sourceBox = node(doc, 'div', 'sr-box');
    sourceBox.append(node(doc, 'h3', '', tReplay('group.sources', null, lang)));
    const sourceRow = node(doc, 'div', 'sr-row');
    const sourceField = node(doc, 'label', '', tReplay('status.source', null, lang));
    const sourceSelect = node(doc, 'select');
    option(doc, sourceSelect, 'live', tReplay('source.live', null, lang));
    option(doc, sourceSelect, 'A', tReplay('source.a', null, lang));
    option(doc, sourceSelect, 'B', tReplay('source.b', null, lang));
    sourceSelect.value = engine.outputSource;
    sourceSelect.addEventListener('change', () => { engine.onAir(sourceSelect.value); refresh(); });
    sourceField.append(sourceSelect);
    const playerField = node(doc, 'label', '', tReplay('player.select', null, lang));
    const playerSelect = node(doc, 'select');
    option(doc, playerSelect, 'A', tReplay('source.a', null, lang));
    option(doc, playerSelect, 'B', tReplay('source.b', null, lang));
    playerSelect.value = engine.selected;
    playerSelect.addEventListener('change', () => { engine.select(playerSelect.value); refresh(); });
    playerField.append(playerSelect);
    sourceRow.append(sourceField, playerField);
    const camField = node(doc, 'label', '', tReplay('camera.select', null, lang));
    const camSelect = node(doc, 'select');
    for (const cam of CAMERAS) option(doc, camSelect, cam.id, `${cam.label} · ${tReplay(cam.nameKey, null, lang)}`);
    camSelect.value = engine.outputCamera;
    camSelect.addEventListener('change', () => { engine.setCamera(engine.selected, camSelect.value); refresh(); });
    camField.append(camSelect);
    const speedField = node(doc, 'label', '', tReplay('speed.select', null, lang));
    const speedSelect = node(doc, 'select');
    for (const speed of SPEEDS) option(doc, speedSelect, String(speed), tReplay('speed.value', { n: Math.round(speed * 100) }, lang));
    speedSelect.value = String(engine.get().speed);
    speedSelect.addEventListener('change', () => { engine.setSpeed(engine.selected, Number(speedSelect.value)); refresh(); });
    speedField.append(speedSelect);
    sourceRow.append(camField, speedField);
    sourceBox.append(sourceRow);

    const timeBox = node(doc, 'div', 'sr-box');
    timeBox.append(node(doc, 'h3', '', tReplay('group.timeline', null, lang)));
    const buttons = node(doc, 'div', 'sr-row');
    const mk = (key, handler, cls = '') => {
      const b = node(doc, 'button', `sr-btn ${cls}`.trim(), tReplay(key, null, lang));
      b.type = 'button';
      b.addEventListener('click', () => { handler(); refresh(); });
      return b;
    };
    buttons.append(
      mk('action.in', () => engine.markIn(engine.selected)),
      mk('action.out', () => engine.markOut(engine.selected)),
      mk('action.jogBack', () => engine.jog(engine.selected, -1)),
      mk('action.jogForward', () => engine.jog(engine.selected, 1)),
      mk('action.play', () => engine.toggle(engine.selected), 'go'),
      mk('action.goLive', () => engine.command('live'))
    );
    const actions = node(doc, 'div', 'sr-row');
    actions.append(
      mk('action.createEvent', () => engine.command('createEvent')),
      mk('action.prepareGoal', () => engine.command('prepareGoal')),
      mk('action.addPlaylist', () => engine.command('playlist'))
    );
    timeBox.append(buttons, actions);
    ui.status = node(doc, 'div', 'sr-status', '');
    timeBox.append(ui.status);

    const cmdBox = node(doc, 'div', 'sr-box');
    cmdBox.append(node(doc, 'h3', '', tReplay('group.command', null, lang)));
    const cmdRow = node(doc, 'div', 'sr-row');
    const input = node(doc, 'input');
    input.placeholder = tReplay('command.placeholder', null, lang);
    const send = mk('action.run', () => {
      const parsed = parseReplayCommand(input.value, lang);
      const result = engine.command(parsed.intent, parsed.args);
      const vars = { ...result.vars };
      if (Object.prototype.hasOwnProperty.call(vars, 'speed')) {
        vars.n = vars.speed == null ? '' : tReplay('reply.playSuffix', { n: Math.round(vars.speed * 100) }, lang);
      }
      if (result.key === 'reply.event') vars.name = localizedName(vars.name, lang);
      ui.reply.textContent = tReplay(result.key, vars, lang);
    }, 'go');
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') send.click(); });
    cmdRow.append(input, send);
    ui.reply = node(doc, 'div', 'sr-reply', '');
    cmdBox.append(cmdRow, ui.reply);

    const listBox = node(doc, 'div', 'sr-box');
    listBox.append(node(doc, 'h3', '', tReplay('playlist.title', null, lang)));
    ui.list = node(doc, 'ul', 'sr-list');
    listBox.append(ui.list);

    side.append(sourceBox, timeBox, cmdBox, listBox);
    grid.append(stage, side);
    panel.append(grid);
    ui.program = program;
    ui.sourceSelect = sourceSelect;
    ui.playerSelect = playerSelect;
    ui.camSelect = camSelect;
    ui.speedSelect = speedSelect;
  }

  function liveSnapshot() {
    return buffer.get(match.tick) || match.snapshot();
  }

  function refresh() {
    if (!ui.status) return;
    ui.sourceSelect.value = engine.outputSource;
    ui.playerSelect.value = engine.selected;
    ui.camSelect.value = engine.outputCamera;
    ui.speedSelect.value = String(engine.get().speed);
    const state = engine.status();
    const p = state.players[state.selected];
    const modeKey = p.mode === 'event' ? 'mode.event' : 'mode.live';
    ui.status.textContent = [
      `${tReplay('status.selected', null, lang)}: ${state.selected}`,
      `${tReplay('status.source', null, lang)}: ${state.outputSource}`,
      `${tReplay('status.mode', null, lang)}: ${tReplay(modeKey, null, lang)}`,
      `${tReplay('status.in', null, lang)}: ${p.inTick ?? '-'}`,
      `${tReplay('status.out', null, lang)}: ${p.outTick ?? '-'}`,
      `${tReplay('status.playhead', null, lang)}: ${p.playhead}`,
      `${tReplay('status.buffer', null, lang)}: ${tReplay('status.frames', { n: state.buffer.count }, lang)}`,
      `${tReplay('status.liveTick', null, lang)}: ${state.liveTick}`
    ].join(' · ');

    ui.list.replaceChildren();
    const items = engine.playlist.list();
    if (!items.length) {
      ui.list.append(node(doc, 'li', '', tReplay('playlist.empty', null, lang)));
    } else {
      for (const item of items) {
        const li = node(doc, 'li');
        li.append(node(doc, 'span', '', localizedName(item.name || item.nameKey, lang)));
        const remove = node(doc, 'button', '', '×');
        remove.type = 'button';
        remove.title = tReplay('action.remove', null, lang);
        remove.setAttribute('aria-label', tReplay('action.remove', null, lang));
        remove.addEventListener('click', () => { engine.playlist.remove(item.id); refresh(); });
        li.append(remove);
        ui.list.append(li);
      }
    }
  }

  function draw() {
    if (!ui.program) return;
    const snapshot = engine.outputSource === 'live' ? liveSnapshot() : engine.snapshotFor(engine.outputSource);
    const camera = getCamera(engine.outputCamera);
    const meta = readMeta(snapshot);
    const names = { blue: tReplay('team.blue', null, lang), orange: tReplay('team.orange', null, lang) };
    const timecode = formatTimecode(meta.clockMs);
    drawReplayView(ui.program.getContext('2d'), camera, snapshot, {
      label: `${camera.label} · ${tReplay(camera.nameKey, null, lang)}`,
      timecode, names, score: meta,
      mode: engine.outputSource === 'live' ? '' : tReplay('mode.event', null, lang),
      recording: engine.outputSource !== 'live',
      selected: engine.outputSource !== 'live'
    });
    ui.thumbCanvases.forEach((canvas, index) => {
      const cam = CAMERAS[index];
      drawReplayView(canvas.getContext('2d'), cam, snapshot, {
        label: `${cam.label} · ${tReplay(cam.nameKey, null, lang)}`,
        timecode, names
      });
    });
  }

  function loop() {
    const now = globalThis.performance?.now?.() ?? Date.now();
    const dt = Math.min(250, Math.max(0, now - last || TICK_MS));
    last = now;
    accumulator += dt;
    while (accumulator >= TICK_MS) {
      match.step();
      buffer.push(match.tick, match.snapshot());
      accumulator -= TICK_MS;
    }
    engine.step(dt);
    draw();
    refresh();
    raf = (globalThis.requestAnimationFrame || ((fn) => setTimeout(fn, 16)))(loop);
  }

  toggle.addEventListener('click', () => {
    panel.hidden = !panel.hidden;
    if (!panel.hidden) refresh();
  });
  doc.addEventListener('onair:lang', applyLang);
  controller.rebuild = () => { build(); refresh(); };
  controller.destroy = () => {
    if (raf) (globalThis.cancelAnimationFrame || clearTimeout)(raf);
    doc.removeEventListener('onair:lang', applyLang);
    toggle.remove(); panel.remove(); root.remove();
    delete root.__controller;
  };

  build();
  refresh();
  last = globalThis.performance?.now?.() ?? Date.now();
  raf = (globalThis.requestAnimationFrame || ((fn) => setTimeout(fn, 16)))(loop);
  return controller;
}

// Opt-in auto injection: set window.__ONAIR_SPORTS_REPLAY_NO_AUTOMOUNT__ = true before import to disable.
if (globalThis.document && !globalThis.__ONAIR_SPORTS_REPLAY_NO_AUTOMOUNT__) {
  const start = () => mountSportsReplay();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
}
