// Testes do zoom/pan da bancada (src/ui/board-zoom.js) com um DOM falso.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { initBoardZoom, getBoardZoom, ZOOM_LIMITS } from '../src/ui/board-zoom.js';

// DOM mínimo: palco rolável, tabuleiro com estilo e documento sem os botões do zoombar.
function fakeEnv({ saved = null, stageW = 1000, stageH = 700 } = {}) {
  const store = new Map();
  if (saved) store.set('onair-zoom-v1', JSON.stringify(saved));
  const listeners = { stage: {}, win: {} };
  const stage = {
    scrollLeft: 0, scrollTop: 0, clientWidth: stageW, clientHeight: stageH,
    addEventListener: (type, fn) => { listeners.stage[type] = fn; },
    removeEventListener: (type) => { delete listeners.stage[type]; },
    getBoundingClientRect: () => ({ left: 0, top: 0, width: stageW, height: stageH }),
  };
  const board = { style: {}, parentElement: null };
  const doc = {
    getElementById: () => null,
    querySelector: () => null,
    dispatchEvent: () => true,
  };
  const win = {
    localStorage: { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)) },
    addEventListener: (type, fn) => { listeners.win[type] = fn; },
    removeEventListener: (type) => { delete listeners.win[type]; },
  };
  return { doc, win, stage, board, store, listeners };
}

const el = { style: {} };

const near = (a, b, eps = 1) => assert.ok(Math.abs(a - b) < eps, `${a} != ${b}`);

test('carrega o zoom salvo e restaura a rolagem em coordenadas do tabuleiro', () => {
  const env = fakeEnv({ saved: { zoom: 1.4, left: 357, top: 214 } });
  const api = initBoardZoom({ ...env, board: { ...env.board, parentElement: el } });
  assert.equal(api.zoom(), 1.4);
  near(env.stage.scrollLeft, 500);
  near(env.stage.scrollTop, 300);
  api.destroy();
});

test('formato antigo (pixels na tela) não multiplica o zoom de novo', () => {
  const env = fakeEnv();
  env.store.set('onair-bancada-zoom-bancada', JSON.stringify({ zoom: 1.4, scrollLeft: 500, scrollTop: 300 }));
  const api = initBoardZoom({ ...env, board: { ...env.board, parentElement: el } });
  assert.equal(api.zoom(), 1.4);
  near(env.stage.scrollLeft, 500);
  near(env.stage.scrollTop, 300);
  api.destroy();
});

test('rolar a bancada é salvo mesmo sem mudar o zoom', async () => {
  const env = fakeEnv();
  const api = initBoardZoom({ ...env, board: { ...env.board, parentElement: el } });
  env.stage.scrollLeft = 350; env.stage.scrollTop = 140;
  env.listeners.stage.scroll();
  await new Promise((r) => setTimeout(r, 250));
  assert.deepEqual(JSON.parse(env.store.get('onair-zoom-v1')), { zoom: 1, left: 350, top: 140 });
  api.destroy();
});

test('enquadrar cabe todos os cards no celular (mínimo abaixo de 50%)', () => {
  const env = fakeEnv({ stageW: 390, stageH: 600 });
  const api = initBoardZoom({ ...env, board: { ...env.board, parentElement: el } });
  const devices = [
    { uid: 'a', x: 0, y: 0 }, { uid: 'b', x: 1900, y: 900 }, { uid: 'c', x: 950, y: 450 },
  ];
  const z = api.fit(devices);
  assert.ok(z < 0.5, `zoom ${z} deveria ser menor que 50%`);
  assert.ok(z >= ZOOM_LIMITS.min);
  api.destroy();
});

test('Ctrl/Cmd e modal aberto não bloqueiam os atalhos do navegador', () => {
  const env = fakeEnv();
  let modal = null;
  env.doc.querySelector = (q) => (q === '.modal.show' ? modal : null);
  const api = initBoardZoom({ ...env, board: { ...env.board, parentElement: el } });
  const prevented = [];
  const key = (extra = {}) => ({ key: '-', target: { matches: () => false }, preventDefault: () => prevented.push(extra.key || '-'), ...extra });
  env.listeners.win.keydown(key({ ctrlKey: true }));
  env.listeners.win.keydown(key({ metaKey: true }));
  assert.deepEqual(prevented, []);
  modal = {};
  env.listeners.win.keydown(key());
  assert.deepEqual(prevented, []);
  modal = null;
  env.listeners.win.keydown(key());
  assert.deepEqual(prevented, ['-']);
  api.destroy();
});

test('uma instância por vez: reinicializar descarta a anterior', () => {
  const env = fakeEnv();
  initBoardZoom({ ...env, board: { ...env.board, parentElement: el } });
  const api2 = initBoardZoom({ ...env, board: { ...env.board, parentElement: el } });
  assert.equal(getBoardZoom(), api2);
  api2.destroy();
  assert.equal(getBoardZoom(), null);
});
