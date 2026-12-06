// MOD-07 / P3 — planta técnica 3D do estúdio de podcast.
// Dado puro: nenhum DOM, nenhum THREE, nenhuma dependência de renderizador.
// Coordenadas em METROS: x = largura (-W/2..+W/2), y = altura (0 = piso),
// z = profundidade (-D/2..+D/2). yaw em radianos, 0 = frente do objeto virada para -z.
//
// Os equipamentos com `type` usam IDs canônicos do catálogo (CATALOG). Estruturas
// (mesa, cadeiras, braços, tratamento acústico, porta) não existem no catálogo e
// recebem `catalogId: null` + `kind` próprio — nunca um ID inventado no catálogo.
//
// Contrato consumido por src/ui/studio3d.js:
//   STUDIO_LAYOUT_CONTRACT, STUDIO_ROOM, STUDIO_EQUIPMENT, STUDIO_DOORS,
//   STUDIO_ACOUSTIC, STUDIO_CABLE_ZONES, STUDIO_POWER_POINTS, STUDIO_LIGHTS,
//   STUDIO_REFERENCE_CABLES, STUDIO_LAYOUT, studioBenchState(),
//   portsOf(), portWorld(), cableLength(), studioTo2D(), findEquipment().
import { CATALOG } from './equipment.js';

export const STUDIO_LAYOUT_CONTRACT = 'onair.studio.layout/1';
export const STUDIO_ID = 'estudio-podcast-a';

export const STUDIO_ROOM = Object.freeze({
  id: STUDIO_ID,
  name: 'Estúdio de podcast A',
  width: 6.2, depth: 5.2, height: 2.85, wall: 0.12,
  floor: 'carvalho-fumado', ceiling: 'absorvedor-acustico',
  note: 'Sala retangular; origem no centro; piso y=0; porta na parede esquerda.'
});

// pose(x, y, z, yaw, pitch) — y é a base do objeto (altura de apoio), não o centro.
const pose = (x, y, z, yaw = 0, pitch = 0) => Object.freeze({ x, y, z, yaw, pitch });
const eq = (o) => Object.freeze({
  structure: false, catalogId: null, ports: null, size: Object.freeze({ w: 0.3, d: 0.3, h: 0.3 }),
  shadow: true, selectable: true, ...o, pose: o.pose || pose(0, 0, 0)
});

// ---------------------------------------------------------------------------
// Inventário posicionado. IDs de uid são canônicos dentro da planta (estáveis).
// ---------------------------------------------------------------------------
export const STUDIO_EQUIPMENT = Object.freeze([
  // Estrutura da conversa
  eq({ uid: 'mesa-01', kind: 'table', name: 'Mesa de conversa 2,4 m', zone: 'talk',
    pose: pose(0, 0, -0.35), size: { w: 2.4, d: 0.95, h: 0.75 }, shadow: true }),
  eq({ uid: 'cadeira-01', kind: 'chair', name: 'Cadeira do apresentador', zone: 'talk',
    pose: pose(-0.62, 0, 0.72, Math.PI), size: { w: 0.52, d: 0.52, h: 0.95 } }),
  eq({ uid: 'cadeira-02', kind: 'chair', name: 'Cadeira da convidada', zone: 'talk',
    pose: pose(0.62, 0, 0.72, Math.PI), size: { w: 0.52, d: 0.52, h: 0.95 } }),

  // Microfones com braço articulado (sobre a mesa, apontando para cada cadeira)
  eq({ uid: 'mic-01', kind: 'mic', type: 'mic-fio', catalogId: 'mic-fio',
    name: 'Microfone do apresentador', zone: 'talk', pose: pose(-0.66, 0.79, -0.30, Math.PI),
    size: { w: 0.09, d: 0.09, h: 0.24 } }),
  eq({ uid: 'braco-mic-01', kind: 'mic-boom', name: 'Braço articulado A', zone: 'talk',
    pose: pose(-1.02, 0.75, -0.62), size: { w: 0.8, d: 0.12, h: 0.62 } }),
  eq({ uid: 'mic-02', kind: 'mic', type: 'mic-fio', catalogId: 'mic-fio',
    name: 'Microfone da convidada', zone: 'talk', pose: pose(0.66, 0.79, -0.30, Math.PI),
    size: { w: 0.09, d: 0.09, h: 0.24 } }),
  eq({ uid: 'braco-mic-02', kind: 'mic-boom', name: 'Braço articulado B', zone: 'talk',
    pose: pose(1.02, 0.75, -0.62), size: { w: 0.8, d: 0.12, h: 0.62 } }),

  // Câmeras em tripé: ambas enquadram a mesa (frente local = -z = para -z do salão)
  eq({ uid: 'cam-01', kind: 'camera', type: 'cam-fixa', catalogId: 'cam-fixa',
    name: 'Câmera A — plano aberto', zone: 'camera', pose: pose(-1.85, 1.42, 1.92, 0.22),
    size: { w: 0.22, d: 0.28, h: 0.16 } }),
  eq({ uid: 'tripe-01', kind: 'tripod', type: 'tripe', catalogId: 'tripe',
    name: 'Tripé da câmera A', zone: 'camera', pose: pose(-1.85, 0, 1.92),
    size: { w: 0.62, d: 0.62, h: 1.42 } }),
  eq({ uid: 'cam-02', kind: 'camera', type: 'cam-fixa', catalogId: 'cam-fixa',
    name: 'Câmera B — close', zone: 'camera', pose: pose(1.85, 1.42, 1.92, -0.24),
    size: { w: 0.22, d: 0.28, h: 0.16 } }),
  eq({ uid: 'tripe-02', kind: 'tripod', type: 'tripe', catalogId: 'tripe',
    name: 'Tripé da câmera B', zone: 'camera', pose: pose(1.85, 0, 1.92),
    size: { w: 0.62, d: 0.62, h: 1.42 } }),

  // House mix encostada na parede frontal (z positivo)
  eq({ uid: 'mesa-regie-01', kind: 'desk', type: 'mesa-regie', catalogId: 'mesa-regie',
    name: 'Bancada da house mix', zone: 'control', pose: pose(0, 0, 2.12, 0),
    size: { w: 2.6, d: 0.62, h: 0.74 } }),
  eq({ uid: 'switcher-01', kind: 'switcher', type: 'switcher-encoder', catalogId: 'switcher-encoder',
    name: 'Mesa de corte compacta', zone: 'control', pose: pose(-0.48, 0.76, 2.02, 0),
    size: { w: 0.40, d: 0.26, h: 0.10 } }),
  eq({ uid: 'mixer-01', kind: 'mixer', type: 'mesa-som', catalogId: 'mesa-som',
    name: 'Mesa de áudio 8 canais', zone: 'control', pose: pose(0.30, 0.76, 2.00, 0),
    size: { w: 0.56, d: 0.34, h: 0.11 } }),
  eq({ uid: 'monitor-01', kind: 'monitor', type: 'monitor', catalogId: 'monitor',
    name: 'Monitor do operador 24"', zone: 'control', pose: pose(-0.48, 0.92, 2.22, 0),
    size: { w: 0.54, d: 0.06, h: 0.34 } }),
  eq({ uid: 'pc-01', kind: 'pc', type: 'pc', catalogId: 'pc',
    name: 'Computador de produção', zone: 'control', pose: pose(1.08, 0, 2.28, 0),
    size: { w: 0.22, d: 0.48, h: 0.46 } }),
  eq({ uid: 'router-01', kind: 'router', type: 'roteador', catalogId: 'roteador',
    name: 'Roteador da house mix', zone: 'control', pose: pose(1.48, 0.76, 2.12, 0),
    size: { w: 0.22, d: 0.16, h: 0.06 } }),
  eq({ uid: 'rack-01', kind: 'rack', type: 'rack-12u', catalogId: 'rack-12u',
    name: 'Rack 12U — áudio/redes', zone: 'control', pose: pose(2.22, 0, 2.18, 0),
    size: { w: 0.55, d: 0.52, h: 0.62 } }),
  eq({ uid: 'regua-01', kind: 'strip', type: 'regua', catalogId: 'regua',
    name: 'Régua de energia A', zone: 'power', pose: pose(-1.05, 0.76, 2.16, 0),
    size: { w: 0.42, d: 0.07, h: 0.05 } }),
  eq({ uid: 'regua-02', kind: 'strip', type: 'regua', catalogId: 'regua',
    name: 'Régua de energia B', zone: 'power', pose: pose(0.86, 0.76, 2.22, 0),
    size: { w: 0.42, d: 0.07, h: 0.05 } }),

  // Iluminação: key e fill com painéis LED reais do catálogo
  eq({ uid: 'light-key-01', kind: 'light', type: 'painel-luz-60w', catalogId: 'painel-luz-60w',
    name: 'Luz principal (key)', zone: 'light', pose: pose(-1.62, 1.35, -1.26, 0.55, 0.22),
    size: { w: 0.60, d: 0.08, h: 0.60 } }),
  eq({ uid: 'light-fill-01', kind: 'light', type: 'painel-luz-60w', catalogId: 'painel-luz-60w',
    name: 'Luz de preenchimento (fill)', zone: 'light', pose: pose(1.62, 1.28, -0.96, -0.58, 0.20),
    size: { w: 0.60, d: 0.08, h: 0.60 } }),

  // Pontos fixos do local (tomadas e internet) — também são dispositivos do motor
  eq({ uid: 'pwr-a', kind: 'power-point', type: 'local-tomada', catalogId: 'local-tomada',
    name: 'Tomada da parede A', zone: 'power', pose: pose(-2.95, 0.32, 2.05, -Math.PI / 2),
    size: { w: 0.16, d: 0.05, h: 0.12 }, shadow: false, selectable: false }),
  eq({ uid: 'pwr-b', kind: 'power-point', type: 'local-tomada', catalogId: 'local-tomada',
    name: 'Tomada da parede B', zone: 'power', pose: pose(-2.95, 0.32, 0.95, -Math.PI / 2),
    size: { w: 0.16, d: 0.05, h: 0.12 }, shadow: false, selectable: false }),
  eq({ uid: 'internet-01', kind: 'internet', type: 'local-internet', catalogId: 'local-internet',
    name: 'Ponto de internet cabeada', zone: 'control', pose: pose(2.95, 0.34, 2.05, -Math.PI / 2),
    size: { w: 0.12, d: 0.05, h: 0.10 }, shadow: false, selectable: false })
]);

// Tratamento acústico: painéis absorvedores, difusores e armadilhas de grave.
export const STUDIO_ACOUSTIC = Object.freeze([
  { id: 'abs-back-1', kind: 'absorber', wall: 'back', pose: pose(-1.95, 1.55, -2.52), size: { w: 1.10, h: 1.20, d: 0.10 }, color: '#29343b' },
  { id: 'abs-back-2', kind: 'absorber', wall: 'back', pose: pose(-0.60, 1.55, -2.52), size: { w: 1.10, h: 1.20, d: 0.10 }, color: '#29343b' },
  { id: 'abs-back-3', kind: 'absorber', wall: 'back', pose: pose(0.75, 1.55, -2.52), size: { w: 1.10, h: 1.20, d: 0.10 }, color: '#31404a' },
  { id: 'abs-back-4', kind: 'absorber', wall: 'back', pose: pose(2.10, 1.55, -2.52), size: { w: 1.10, h: 1.20, d: 0.10 }, color: '#29343b' },
  { id: 'diff-back-1', kind: 'diffuser', wall: 'back', pose: pose(0.08, 2.38, -2.50), size: { w: 1.40, h: 0.42, d: 0.12 }, color: '#6b4c30' },
  { id: 'abs-left-1', kind: 'absorber', wall: 'left', pose: pose(-3.02, 1.45, -1.40), size: { w: 1.00, h: 1.10, d: 0.10 }, color: '#29343b' },
  { id: 'abs-left-2', kind: 'absorber', wall: 'left', pose: pose(-3.02, 1.45, -0.20), size: { w: 1.00, h: 1.10, d: 0.10 }, color: '#31404a' },
  { id: 'abs-right-1', kind: 'absorber', wall: 'right', pose: pose(3.02, 1.45, -1.30), size: { w: 1.00, h: 1.10, d: 0.10 }, color: '#29343b' },
  { id: 'abs-right-2', kind: 'absorber', wall: 'right', pose: pose(3.02, 1.45, 0.10), size: { w: 1.00, h: 1.10, d: 0.10 }, color: '#31404a' },
  { id: 'cloud-1', kind: 'cloud', wall: 'ceiling', pose: pose(-1.10, 2.72, -0.60), size: { w: 1.60, h: 0.08, d: 1.10 }, color: '#33404a' },
  { id: 'cloud-2', kind: 'cloud', wall: 'ceiling', pose: pose(1.10, 2.72, -0.60), size: { w: 1.60, h: 0.08, d: 1.10 }, color: '#33404a' },
  { id: 'bass-1', kind: 'bass-trap', wall: 'corner-bl', pose: pose(-2.88, 0.85, -2.36), size: { w: 0.42, h: 1.70, d: 0.42 }, color: '#242d34' },
  { id: 'bass-2', kind: 'bass-trap', wall: 'corner-br', pose: pose(2.88, 0.85, -2.36), size: { w: 0.42, h: 1.70, d: 0.42 }, color: '#242d34' },
  { id: 'bass-3', kind: 'bass-trap', wall: 'corner-fl', pose: pose(-2.88, 0.85, 2.36), size: { w: 0.42, h: 1.70, d: 0.42 }, color: '#242d34' },
  { id: 'bass-4', kind: 'bass-trap', wall: 'corner-fr', pose: pose(2.88, 0.85, 2.36), size: { w: 0.42, h: 1.70, d: 0.42 }, color: '#242d34' }
]);

export const STUDIO_DOORS = Object.freeze([
  Object.freeze({
    id: 'door-entrada', label: 'Porta de entrada', wall: 'left',
    center: pose(-3.08, 0, 1.55), width: 0.92, height: 2.10, leaf: 0.045,
    hinge: 'back', swing: 'in', angleDeg: -38,
    frame: { w: 0.07, d: 0.14 }, handle: { y: 1.05, length: 0.12 },
    note: 'Vão real na parede esquerda; a folha gira para dentro e não corta a rota dos cabos.'
  })
]);

export const STUDIO_CABLE_ZONES = Object.freeze([
  { id: 'z-mesa', label: 'Canal sob a mesa', kind: 'raceway', color: '#ffb21e', y: 0.06,
    points: [pose(-1.15, 0.06, -0.85), pose(-1.15, 0.06, -0.20), pose(1.15, 0.06, -0.20), pose(1.15, 0.06, -0.85)] },
  { id: 'z-parede', label: 'Eletroduto da parede frontal', kind: 'wall-channel', color: '#ec3b32', y: 0.22,
    points: [pose(-2.90, 0.22, 2.42), pose(-1.00, 0.22, 2.42), pose(1.00, 0.22, 2.42), pose(2.90, 0.22, 2.42)] },
  { id: 'z-piso', label: 'Rota de piso (câmeras)', kind: 'floor-tape', color: '#4aa3ff', y: 0.015,
    points: [pose(-1.85, 0.015, 1.92), pose(-1.85, 0.015, 2.42), pose(-0.60, 0.015, 2.42), pose(-0.60, 0.015, 2.16)] },
  { id: 'z-rack', label: 'Patch do rack', kind: 'patch-field', color: '#2fcf63', y: 0.55,
    points: [pose(2.22, 0.55, 2.18), pose(2.22, 0.55, 1.80), pose(1.48, 0.55, 1.80), pose(1.48, 0.76, 2.12)] }
]);

export const STUDIO_POWER_POINTS = Object.freeze([
  { id: 'pwr-a', uid: 'pwr-a', circuit: 'C1', capacityVa: 1800, outlets: 3, wall: 'left', x: -2.95, z: 2.05 },
  { id: 'pwr-b', uid: 'pwr-b', circuit: 'C1', capacityVa: 1800, outlets: 3, wall: 'left', x: -2.95, z: 0.95 },
  { id: 'regua-01', uid: 'regua-01', circuit: 'C1', capacityVa: 1100, outlets: 4, wall: 'desk', x: -1.05, z: 2.16 },
  { id: 'regua-02', uid: 'regua-02', circuit: 'C2', capacityVa: 1100, outlets: 4, wall: 'desk', x: 0.86, z: 2.22 }
]);

export const STUDIO_LIGHTS = Object.freeze([
  { id: 'key', uid: 'light-key-01', role: 'key', watts: 60, kelvin: 5600, direction: pose(-0.55, -0.35, 0.75), intensity: 0.85 },
  { id: 'fill', uid: 'light-fill-01', role: 'fill', watts: 60, kelvin: 4300, direction: pose(0.65, -0.20, 0.70), intensity: 0.42 }
]);

// Patch de referência: todas as portas existem no catálogo dos tipos correspondentes.
export const STUDIO_REFERENCE_CABLES = Object.freeze([
  { id: 's-ac-a-regua1', type: 'ac', from: { uid: 'pwr-a', port: 'out-ac-1' }, to: { uid: 'regua-01', port: 'in-ac-1' } },
  { id: 's-ac-b-regua2', type: 'ac', from: { uid: 'pwr-b', port: 'out-ac-1' }, to: { uid: 'regua-02', port: 'in-ac-1' } },
  { id: 's-ac-cam1', type: 'ac', from: { uid: 'regua-01', port: 'out-ac-1' }, to: { uid: 'cam-01', port: 'in-ac-1' } },
  { id: 's-ac-cam2', type: 'ac', from: { uid: 'regua-01', port: 'out-ac-2' }, to: { uid: 'cam-02', port: 'in-ac-1' } },
  { id: 's-ac-switcher', type: 'ac', from: { uid: 'regua-01', port: 'out-ac-3' }, to: { uid: 'switcher-01', port: 'in-ac-1' } },
  { id: 's-ac-mixer', type: 'ac', from: { uid: 'regua-01', port: 'out-ac-4' }, to: { uid: 'mixer-01', port: 'in-ac-1' } },
  { id: 's-ac-monitor', type: 'ac', from: { uid: 'regua-02', port: 'out-ac-1' }, to: { uid: 'monitor-01', port: 'in-ac-1' } },
  { id: 's-ac-pc', type: 'ac', from: { uid: 'regua-02', port: 'out-ac-2' }, to: { uid: 'pc-01', port: 'in-ac-1' } },
  { id: 's-ac-router', type: 'ac', from: { uid: 'regua-02', port: 'out-ac-3' }, to: { uid: 'router-01', port: 'in-ac-1' } },
  { id: 's-ac-key', type: 'ac', from: { uid: 'regua-02', port: 'out-ac-4' }, to: { uid: 'light-key-01', port: 'in-ac-1' } },
  { id: 's-ac-fill', type: 'ac', from: { uid: 'pwr-a', port: 'out-ac-2' }, to: { uid: 'light-fill-01', port: 'in-ac-1' } },
  { id: 's-cam1-switcher', type: 'hdmi', from: { uid: 'cam-01', port: 'out-hdmi-1' }, to: { uid: 'switcher-01', port: 'in-hdmi-1' } },
  { id: 's-cam2-switcher', type: 'hdmi', from: { uid: 'cam-02', port: 'out-hdmi-1' }, to: { uid: 'switcher-01', port: 'in-hdmi-2' } },
  { id: 's-mic1-mixer', type: 'xlr', from: { uid: 'mic-01', port: 'out-xlr-1' }, to: { uid: 'mixer-01', port: 'in-xlr-1' } },
  { id: 's-mic2-mixer', type: 'xlr', from: { uid: 'mic-02', port: 'out-xlr-1' }, to: { uid: 'mixer-01', port: 'in-xlr-2' } },
  { id: 's-mixer-switcher', type: 'xlr', from: { uid: 'mixer-01', port: 'out-xlr-1' }, to: { uid: 'switcher-01', port: 'in-xlr-1' } },
  { id: 's-switcher-monitor', type: 'hdmi', from: { uid: 'switcher-01', port: 'out-hdmi-1' }, to: { uid: 'monitor-01', port: 'in-hdmi-1' } },
  { id: 's-switcher-pc', type: 'usb', from: { uid: 'switcher-01', port: 'out-usb-1' }, to: { uid: 'pc-01', port: 'in-usb-1' } },
  { id: 's-switcher-router', type: 'rj45', from: { uid: 'switcher-01', port: 'out-rj45-1' }, to: { uid: 'router-01', port: 'in-rj45-1' } },
  { id: 's-router-internet', type: 'rj45', from: { uid: 'router-01', port: 'out-rj45-1' }, to: { uid: 'internet-01', port: 'in-rj45-1' } }
]);

export const STUDIO_LAYOUT = Object.freeze({
  contract: STUDIO_LAYOUT_CONTRACT,
  id: STUDIO_ID,
  room: STUDIO_ROOM,
  equipment: STUDIO_EQUIPMENT,
  doors: STUDIO_DOORS,
  acoustic: STUDIO_ACOUSTIC,
  cableZones: STUDIO_CABLE_ZONES,
  powerPoints: STUDIO_POWER_POINTS,
  lights: STUDIO_LIGHTS,
  referenceCables: STUDIO_REFERENCE_CABLES,
  origin: 'x: -3,10..3,10 m · y: 0..2,85 m · z: -2,60..2,60 m'
});

export const findEquipment = (uid, layout = STUDIO_LAYOUT) =>
  layout.equipment.find((e) => e.uid === uid) || null;

// Portas canônicas do equipamento: vêm do catálogo, nunca são reescritas aqui.
export function portsOf(uid, catalog = CATALOG, layout = STUDIO_LAYOUT) {
  const e = findEquipment(uid, layout);
  const def = e && catalog[e.type];
  return def && Array.isArray(def.ports) ? def.ports : [];
}

// Âncora local da porta dentro do equipamento. Determinística e estável: a porta
// nº N fica na face traseira, distribuída em linha, com altura por direção.
export function portLocal(uid, portId, catalog = CATALOG, layout = STUDIO_LAYOUT) {
  const e = findEquipment(uid, layout);
  const ports = portsOf(uid, catalog, layout);
  const index = Math.max(0, ports.findIndex((p) => p.id === portId));
  const type = ports[index]?.type || 'sdi';
  const dir = ports[index]?.dir || 'out';
  const size = e?.size || { w: 0.3, d: 0.3, h: 0.3 };
  const cols = Math.max(1, Math.min(6, ports.length));
  const span = Math.max(0.08, size.w * 0.74);
  const x = cols === 1 ? 0 : -span / 2 + (span * index) / (cols - 1);
  const y = dir === 'in' ? size.h * 0.20 : -size.h * 0.12;
  const z = size.d / 2 + 0.012;
  return { x, y, z, type, dir, portId };
}

const rotY = (p, yaw) => ({
  x: p.x * Math.cos(yaw) + p.z * Math.sin(yaw),
  y: p.y,
  z: -p.x * Math.sin(yaw) + p.z * Math.cos(yaw)
});

// Posição da porta no mundo, lendo a pose do estado (scene-state ou legado).
export function portWorld(state, ref, catalog = CATALOG, layout = STUDIO_LAYOUT, fallbackPose = null) {
  const e = findEquipment(ref?.uid, layout);
  if (!e) return null;
  const stored = state?.poses?.[e.uid] || state?.devices?.find((d) => d?.uid === e.uid)?.pose || fallbackPose || e.pose;
  const p = e.pose;
  const local = portLocal(e.uid, ref?.port, catalog, layout);
  const base = {
    x: (stored?.x ?? p.x) + (e.pose.x - p.x),
    y: (stored?.y ?? p.y) + (e.pose.y - p.y),
    z: (stored?.z ?? p.z) + (e.pose.z - p.z)
  };
  // scene-state guarda rotação em `rotationY`; saves legados usam `yaw`.
  const yaw = Number.isFinite(stored?.yaw) ? stored.yaw
    : Number.isFinite(stored?.rotationY) ? stored.rotationY : p.yaw;
  const rotated = rotY({ x: local.x, y: local.y, z: local.z }, yaw);
  return { x: base.x + rotated.x, y: base.y + rotated.y, z: base.z + rotated.z, type: local.type, dir: local.dir };
}

// Comprimento real do cabo: distância entre portas + folga de 8% (curvatura/arranjo).
export function cableLength(state, cable, catalog = CATALOG, layout = STUDIO_LAYOUT) {
  const a = portWorld(state, cable?.from, catalog, layout);
  const b = portWorld(state, cable?.to, catalog, layout);
  if (!a || !b) return 0;
  const straight = Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
  return Math.round(straight * 1.08 * 100) / 100;
}

// Conversão para a bancada 2D (px), sem criar estado paralelo: só projeção.
export function studioTo2D(point, width = 900, height = 600, room = STUDIO_ROOM) {
  const x = ((point.x + room.width / 2) / room.width) * width;
  const y = ((point.z + room.depth / 2) / room.depth) * height;
  return { x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10 };
}

// Estado compatível com o motor 2D: devices + cables + poses (pose em metros).
// `state` é a única fonte de verdade; scene-state pode adotá-lo e estendê-lo.
export function studioBenchState(catalog = CATALOG, layout = STUDIO_LAYOUT) {
  const devices = [];
  const poses = {};
  for (const e of layout.equipment) {
    poses[e.uid] = { ...e.pose };
    if (e.type && catalog[e.type]) {
      devices.push({ uid: e.uid, type: e.type, ...studioTo2D(e.pose) });
    }
  }
  return {
    contract: STUDIO_LAYOUT_CONTRACT,
    phaseId: STUDIO_ID,
    devices,
    cables: layout.referenceCables.map((c) => ({
      id: c.id, type: c.type, from: { ...c.from }, to: { ...c.to }
    })),
    poses,
    power: {},
    studio: { id: layout.id, reference: true }
  };
}
