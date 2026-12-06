// Kit arquitetural reutilizável para ambientes 3D futuros (Laboratório 3D).
// Prepara zonas, iluminação, rotas de cabo e blueprints compatíveis com
// `scene-state.js` e `CATALOG`, sem criar listas paralelas de equipamentos.
//
// Contrato: onair.venue-kit3d/1

import { CATALOG } from './equipment.js';

export const VENUE_KIT_CONTRACT = 'onair.venue-kit3d/1';

export const REUSABLE_ZONES = Object.freeze({
  stage: Object.freeze({ id: 'stage', label: 'Palco / Apresentação', role: 'capture', floorColor: '#2d2620' }),
  foh: Object.freeze({ id: 'foh', label: 'House Mix / FOH', role: 'control', floorColor: '#1f262e' }),
  obVan: Object.freeze({ id: 'ob-van', label: 'Unidade Móvel (OB Van)', role: 'control', floorColor: '#1a222b' }),
  cameraPit: Object.freeze({ id: 'camera-pit', label: 'Posição de Câmeras', role: 'camera', floorColor: '#222b26' }),
  powerDistro: Object.freeze({ id: 'power-distro', label: 'Distribuição Elétrica', role: 'power', floorColor: '#2c1e1e' }),
  broadcastRack: Object.freeze({ id: 'broadcast-rack', label: 'Rack Técnico / Rede', role: 'rack', floorColor: '#1b242c' })
});

const slot = (uid, type, zoneId, x, y, z, rotationY = 0, fixed = false) =>
  Object.freeze({ uid, type, zoneId, x, y, z, rotationY, fixed });

export const VENUE_BLUEPRINTS = Object.freeze({
  auditorio: Object.freeze({
    id: 'auditorio',
    name: 'Auditório Corporativo',
    status: 'blueprint-reutilizavel',
    bounds: Object.freeze({ width: 16, depth: 20, height: 6.5 }),
    lighting: Object.freeze({ keyKelvin: 5600, fillKelvin: 4300, ambient: 0.42 }),
    zones: Object.freeze(['stage', 'camera-pit', 'foh', 'power-distro']),
    placements: Object.freeze([
      slot('aud-cam-a', 'cam-fixa', 'camera-pit', -3.2, 1.5, 4.5, 0.35),
      slot('aud-cam-b', 'cam-fixa', 'camera-pit', 3.2, 1.5, 4.5, -0.35),
      slot('aud-switcher', 'switcher-encoder', 'foh', -0.6, 0.85, 8.2, 0),
      slot('aud-mixer', 'mesa-som', 'foh', 0.6, 0.85, 8.2, 0),
      slot('aud-monitor', 'monitor', 'foh', -0.6, 1.15, 8.4, 0),
      slot('aud-pc', 'pc', 'foh', 1.5, 0.4, 8.3, 0),
      slot('aud-light-key', 'painel-luz-60w', 'stage', -4.0, 3.8, -4.5, 0.45),
      slot('aud-regua', 'regua', 'power-distro', -1.8, 0.8, 8.2, 0),
      slot('aud-pwr', 'local-tomada', 'power-distro', -7.6, 0.35, 8.0, -Math.PI / 2, true),
      slot('aud-net', 'local-internet', 'foh', 7.6, 0.35, 8.0, Math.PI / 2, true)
    ])
  }),
  'unidade-movel': Object.freeze({
    id: 'unidade-movel',
    name: 'Unidade Móvel (OB Van)',
    status: 'blueprint-reutilizavel',
    bounds: Object.freeze({ width: 2.5, depth: 8.4, height: 2.35 }),
    lighting: Object.freeze({ keyKelvin: 4800, fillKelvin: 5600, ambient: 0.34 }),
    zones: Object.freeze(['ob-van', 'broadcast-rack', 'power-distro']),
    placements: Object.freeze([
      slot('ob-switcher', 'switcher-encoder', 'ob-van', -0.45, 0.82, -1.2, Math.PI / 2),
      slot('ob-mixer', 'mesa-som', 'ob-van', -0.45, 0.82, 0.8, Math.PI / 2),
      slot('ob-monitor', 'monitor', 'ob-van', -0.75, 1.32, -1.2, Math.PI / 2),
      slot('ob-rack', 'rack-12u', 'broadcast-rack', 0.65, 0.0, 2.6, -Math.PI / 2),
      slot('ob-pc', 'pc', 'ob-van', -0.45, 0.3, -2.4, Math.PI / 2),
      slot('ob-regua', 'regua', 'power-distro', 0.65, 0.7, 1.8, -Math.PI / 2),
      slot('ob-pwr', 'local-tomada', 'power-distro', 1.1, 0.3, 3.6, -Math.PI / 2, true),
      slot('ob-net', 'local-internet', 'broadcast-rack', 1.1, 0.3, 3.2, -Math.PI / 2, true)
    ])
  }),
  show: Object.freeze({
    id: 'show',
    name: 'Palco de Show / Festival',
    status: 'blueprint-reutilizavel',
    bounds: Object.freeze({ width: 24, depth: 28, height: 9.0 }),
    lighting: Object.freeze({ keyKelvin: 5600, fillKelvin: 3800, ambient: 0.28 }),
    zones: Object.freeze(['stage', 'camera-pit', 'foh', 'power-distro']),
    placements: Object.freeze([
      slot('show-cam-foh', 'cam-fixa', 'foh', 0.0, 2.2, 11.5, 0),
      slot('show-cam-pit', 'cam-fixa', 'camera-pit', -4.5, 1.4, -3.0, 0.4),
      slot('show-switcher', 'switcher-encoder', 'foh', -0.8, 0.9, 12.2, 0),
      slot('show-mixer', 'mesa-som', 'foh', 0.9, 0.9, 12.2, 0),
      slot('show-monitor', 'monitor', 'foh', -0.8, 1.25, 12.4, 0),
      slot('show-rack', 'rack-12u', 'broadcast-rack', 2.4, 0.0, 12.2, 0),
      slot('show-pwr', 'local-tomada', 'power-distro', -11.4, 0.35, 12.0, -Math.PI / 2, true),
      slot('show-net', 'local-internet', 'foh', 11.4, 0.35, 12.0, Math.PI / 2, true)
    ])
  }),
  congresso: Object.freeze({
    id: 'congresso',
    name: 'Plenária de Congresso',
    status: 'blueprint-reutilizavel',
    bounds: Object.freeze({ width: 20, depth: 24, height: 7.0 }),
    lighting: Object.freeze({ keyKelvin: 5200, fillKelvin: 4500, ambient: 0.45 }),
    zones: Object.freeze(['stage', 'camera-pit', 'foh', 'broadcast-rack', 'power-distro']),
    placements: Object.freeze([
      slot('cong-cam-1', 'cam-fixa', 'camera-pit', -3.8, 1.55, 5.5, 0.3),
      slot('cong-cam-2', 'cam-fixa', 'camera-pit', 3.8, 1.55, 5.5, -0.3),
      slot('cong-switcher', 'switcher-encoder', 'foh', -0.7, 0.85, 10.2, 0),
      slot('cong-mixer', 'mesa-som', 'foh', 0.7, 0.85, 10.2, 0),
      slot('cong-monitor', 'monitor', 'foh', -0.7, 1.18, 10.4, 0),
      slot('cong-pc', 'pc', 'foh', 1.8, 0.35, 10.2, 0),
      slot('cong-regua', 'regua', 'power-distro', -1.9, 0.8, 10.2, 0),
      slot('cong-pwr', 'local-tomada', 'power-distro', -9.4, 0.35, 10.0, -Math.PI / 2, true),
      slot('cong-net', 'local-internet', 'broadcast-rack', 9.4, 0.35, 10.0, Math.PI / 2, true)
    ])
  })
});

export function listVenueBlueprints() {
  return Object.values(VENUE_BLUEPRINTS).map((b) => ({
    id: b.id,
    name: b.name,
    status: b.status,
    bounds: b.bounds,
    zones: b.zones,
    equipmentCount: b.placements.length
  }));
}

/**
 * Instancia um blueprint reutilizável no formato exato esperado por
 * `scene-state.js` (`createSceneState({ bench, venue, catalog })`), validando
 * todos os tipos contra o catálogo canônico (sem inventário paralelo).
 */
export function instantiateVenueBlueprint(id, catalog = CATALOG) {
  const bp = VENUE_BLUEPRINTS[id];
  if (!bp) throw new RangeError(`blueprint de ambiente desconhecido: ${id}`);
  const missingTypes = bp.placements
    .map((p) => p.type)
    .filter((t) => !catalog[t]);
  if (missingTypes.length) {
    throw new Error(`tipos ausentes no catálogo canônico: ${missingTypes.join(', ')}`);
  }
  const devices = bp.placements.map((p) => ({
    uid: p.uid,
    type: p.type,
    x: Math.round(((p.x + bp.bounds.width / 2) / bp.bounds.width) * 900),
    y: Math.round(((p.z + bp.bounds.depth / 2) / bp.bounds.depth) * 600)
  }));
  return {
    contract: VENUE_KIT_CONTRACT,
    bench: { phaseId: bp.id, devices, cables: [] },
    venue: {
      id: bp.id,
      name: bp.name,
      bounds: { ...bp.bounds },
      lighting: { ...bp.lighting },
      placements: bp.placements.map((p) => ({ ...p }))
    }
  };
}
