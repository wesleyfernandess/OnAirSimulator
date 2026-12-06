// Laboratório 3D (experimental) — testes do kit reutilizável de ambientes,
// manifesto canônico de assets, validador de segurança e orientação das 8 câmeras.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CATALOG } from '../src/data/equipment.js';
import * as sceneState from '../src/data/scene-state.js';
import {
  VENUE_KIT_CONTRACT,
  REUSABLE_ZONES,
  listVenueBlueprints,
  instantiateVenueBlueprint
} from '../src/data/venue-kit-3d.js';
import {
  ASSETS3D_MANIFEST_CONTRACT,
  ASSETS3D_MANIFEST,
  ALLOWED_LICENSES,
  sanitizeAssetUrl,
  validateSceneAsset
} from '../src/data/assets3d-manifest.js';
import { createMatchBridge, CAMERA_IDS } from '../src/data/sports-engine-bridge.js';
import { cameraPose } from '../src/data/sports-3d-adapter.js';

test('lab3d · blueprints reutilizáveis integram direto com scene-state e catálogo', () => {
  const list = listVenueBlueprints();
  assert.deepEqual(list.map((b) => b.id).sort(), ['auditorio', 'congresso', 'show', 'unidade-movel']);
  assert.ok(Object.keys(REUSABLE_ZONES).length >= 6);
  for (const item of list) {
    const inst = instantiateVenueBlueprint(item.id, CATALOG);
    assert.equal(inst.contract, VENUE_KIT_CONTRACT);
    const state = sceneState.createSceneState({ bench: inst.bench, venue: inst.venue, catalog: CATALOG });
    const summary = sceneState.sceneSummary(state);
    assert.equal(summary.devices.length, item.equipmentCount);
    for (const dev of summary.devices) {
      assert.ok(CATALOG[dev.type], `${item.id}: tipo ${dev.type} existe no catálogo`);
    }
  }
  assert.throws(() => instantiateVenueBlueprint('inexistente', CATALOG), RangeError);
});

test('lab3d · manifesto de assets cobre estúdio e estádio com licenças verificadas e LOD', () => {
  assert.equal(ASSETS3D_MANIFEST_CONTRACT, 'onair.assets3d.manifest/1');
  assert.ok(ASSETS3D_MANIFEST.length >= 18);
  const ids = new Set();
  for (const entry of ASSETS3D_MANIFEST) {
    assert.ok(!ids.has(entry.id), `id duplicado: ${entry.id}`);
    ids.add(entry.id);
    assert.ok(ALLOWED_LICENSES.includes(entry.licenca), `licença não permitida: ${entry.licenca}`);
    assert.ok(entry.dimensoes.w > 0 && entry.dimensoes.d > 0 && entry.dimensoes.h > 0);
    assert.ok(entry.lod.high >= entry.lod.medium && entry.lod.medium >= entry.lod.low);
    const res = validateSceneAsset(entry);
    assert.equal(res.ok, true, `${entry.id}: ${res.errors.join(', ')}`);
  }
});

test('lab3d · segurança bloqueia javascript:, URLs externas, path traversal e payloads executáveis', () => {
  assert.equal(sanitizeAssetUrl('assets/models/cam.glb').ok, true);
  assert.equal(sanitizeAssetUrl('javascript:alert(1)').ok, false);
  assert.equal(sanitizeAssetUrl('data:text/html,<script>1</script>').ok, false);
  assert.equal(sanitizeAssetUrl('https://cdn.externo.example/model.glb').ok, false);
  assert.equal(sanitizeAssetUrl('//evil.example/x.glb').ok, false);
  assert.equal(sanitizeAssetUrl('../../etc/passwd').ok, false);

  const badLicense = validateSceneAsset({ id: 'x', licenca: 'unknown', lod: { high: 10, medium: 5, low: 2 } });
  assert.equal(badLicense.ok, false);
  assert.ok(badLicense.errors.some((e) => e.includes('licenca-nao-verificada')));

  const badExec = validateSceneAsset({
    id: 'x',
    licenca: 'MIT',
    lod: { high: 10, medium: 5, low: 2 },
    onLoad: 'alert(1)',
    url: 'https://evil.example/a.glb',
    bytes: 50 * 1024 * 1024,
    triangles: 999999,
    textures: [{ url: 'javascript:void(0)', width: 8192, height: 8192 }]
  });
  assert.equal(badExec.ok, false);
  assert.ok(badExec.errors.some((e) => e.includes('chave-proibida:onLoad')));
  assert.ok(badExec.errors.some((e) => e.includes('url-externa-bloqueada')));
  assert.ok(badExec.errors.some((e) => e.includes('tamanho-excedido')));
  assert.ok(badExec.errors.some((e) => e.includes('triangulos-excedidos')));
  assert.ok(badExec.errors.some((e) => e.includes('textura-dimensao-excedida')));
});

test('lab3d · todas as 8 câmeras do estádio mantêm orientação vertical correta (sem inversão)', () => {
  const bridge = createMatchBridge({ seed: 'estadio-orientacao' });
  for (const id of CAMERA_IDS) {
    const pose = cameraPose(bridge, id);
    if (Math.abs(pose.forward[1]) < 0.98) {
      assert.ok(pose.up[1] > 0.9, `${id} deve apontar para cima (+Y), obtido up=${pose.up.join(',')}`);
    }
    assert.ok(pose.viewMatrix.every(Number.isFinite));
  }
});
