import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CATALOG } from '../src/data/equipment.js';
const ids = ["tripe-estudio","tripe-transmissao","tripe-viagem","tripe-fluido-100","tripe-fluido-75","tripe-engate-rapido","tripe-mesa","tripe-palco","pedestal-rodizio","pedestal-pesado","monope-carbono","monope-fluido","gimbal-3-eixos","gimbal-profissional","gimbal-colete","slider-1m","slider-2m-motor","grua-3m","grua-6m","tripe-mic-girafa","tripe-mic-baixo","suporte-monitor-duplo","suporte-monitor-parede","rack-6u","rack-16u","rack-42u","case-rack-12u","case-rack-24u","truss-1m","truss-4m","truss-clamp","truss-base-sapata","praticavel-palco","escada-palco","saco-areia","passa-cabo","mesa-regie","carrinho-carga","luz-softbox-60x90","luz-softbox-90x120","painel-luz-60w","painel-luz-200w","painel-luz-1x1-rgb","par-led-18x10","par-led-64-rgbw","par-halogeno-1000","moving-head-beam-230","moving-head-wash-19x40","luz-fresnel-300","luz-barra-led-1m","controlador-dmx-24","controlador-dmx-usb","controlador-dmx-artnet","splitter-dmx","repetidor-dmx","dimmer-dmx-8","dimmer-dmx-12","dimmer-dmx-rack-6","luz-sombrinha-1m","luz-kit-gelatinas","luz-pedestal-3m","luz-grampo-c","projetor-5000","projetor-curta-distancia","projetor-10k","projetor-20k-laser","tela-projecao-4x3","tela-projecao-6x4","tela-projecao-retratil","painel-led-outdoor","painel-led-indoor","processadora-led-compacta","processadora-led-8k","conv-hdmi-ndi","conv-ndi-sdi","conv-usbc-sdi","conv-fibra-hdmi","extensor-hdmi-rede","tv-retorno-43","tv-retorno-55","player-midia-hdmi","monitor-video-assist-7","conv-ndi-hdmi-4","controlador-videowall"];
test('lote 65: equipamentos presentes e sem duplicatas', () => {
  for (const id of ids) assert.ok(CATALOG[id], id + ' ausente');
  assert.equal(new Set(Object.keys(CATALOG)).size, Object.keys(CATALOG).length);
});
test('lote 65: traducao e portas', () => {
  for (const id of ids) {
    const e = CATALOG[id];
    assert.ok(e.name.pt && e.name.en && e.name.es, id);
    assert.ok(e.desc.pt && e.desc.en && e.desc.es, id);
    for (const p of e.ports) assert.ok(p.label.pt && p.label.en && p.label.es, id + '/' + p.id);
  }
});
