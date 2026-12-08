import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CATALOG } from '../src/data/equipment.js';
const ids = ["cam-4k-fixa","cam-mirrorless-4k","cam-cinema-6k","cam-broadcast-4k","cam-ptz-20x","cam-ptz-30x","cam-pov-mini","cam-pov-bateria","cam-dslr-full","cam-action","cam-documentos","cam-estudio-4k","cam-box","cam-ip-4k","cam-360","cam-cinema-8k","cam-ptz-12x","lente-16-35","lente-35","lente-50","lente-70-200","lente-macro-100","lente-cine-25","lente-24-105","lente-100-400","bateria-vmount","adaptador-lente","bateria-dummy","placa-vmount","teleconversor","carregador-vmount","switcher-sdi-4","switcher-compacta-4k","switcher-hibrida-6","switcher-sdi-8-aux","switcher-sdi-12","switcher-hdmi-6","switcher-portatil-3","gravador-hdmi-1","gravador-4k","gravador-sdi-4","gravador-redundante","gravador-portatil","servidor-replay-8","servidor-replay-portatil","gerador-caracteres-4k","gerador-caracteres-autonomo","servidor-playback-sdi","servidor-playback-automatico","teleprompter-19","teleprompter-compacto","teleprompter-duplo","conv-hdmi-fibra","conv-fibra-sdi","conv-sdi-hdmi-4k","conv-hdmi-sdi-12g","conv-usbc-hdmi","conv-hdmi-usbc","conv-sdi-ndi","dist-sdi-duplo","dist-hdmi-16","dist-hibrido","matriz-sdi-8","matriz-hdmi-8","switch-hdmi-8","monitor-campo-5","monitor-campo-7-sdi","monitor-15","monitor-32-4k","monitor-multiview-8","monitor-oled-27","projetor-4k","projetor-laser","painel-led-2","processadora-led-4k","notebook-workstation","mini-pc-playback","workstation-pcie4","pc-corte-compacto","servidor-gravacao","cap-sdi-4k","captura-usb-4k","ssd-externo"];
test('lote 63: equipamentos presentes e sem duplicatas', () => {
  for (const id of ids) assert.ok(CATALOG[id], id + ' ausente');
  assert.equal(new Set(Object.keys(CATALOG)).size, Object.keys(CATALOG).length);
});
test('lote 63: traducao e portas', () => {
  for (const id of ids) {
    const e = CATALOG[id];
    assert.ok(e.name.pt && e.name.en && e.name.es, id);
    assert.ok(e.desc.pt && e.desc.en && e.desc.es, id);
    for (const p of e.ports) assert.ok(p.label.pt && p.label.en && p.label.es, id + '/' + p.id);
  }
});
