// P2-006 — auditoria visual e de assets do catálogo completo (420 itens).
// Prova, sem tocar em dados do jogo: toda chave de ícone existe no mapa do app,
// toda arte específica existe no index.json e no disco, e item sem arte usa ícone genérico válido.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { EQUIPMENT } from '../src/data/equipment.js';
import { ICONS, icon } from '../src/ui/icons.js';

const iconsRoot = fileURLToPath(new URL('../assets/icons/', import.meta.url));
const iconIndex = JSON.parse(readFileSync(join(iconsRoot, 'index.json'), 'utf8'));

// Caminho lógico usado no campo `img` (sem extensão) e no app: assets/icons/<cat>/<nome>.webp
const indexPath = (cat, name) => `${cat}/${name}`;
const indexed = new Set(Object.entries(iconIndex).flatMap(([cat, names]) => names.map((name) => indexPath(cat, name))));

const artFile = (img) => join(iconsRoot, `${img}.webp`);
const exists = (file) => {
  try {
    return statSync(file).isFile();
  } catch {
    return false;
  }
};

const withArt = EQUIPMENT.filter((e) => e.img);
const withoutArt = EQUIPMENT.filter((e) => !e.img);
const IMG_PATTERN = /^(video|tv|audio|sem-fio|hdmi|iluminacao|computadores|rede|energia|equipe|gerado)\/[a-z0-9]+(?:-[a-z0-9]+)*$/;

test('assets: o catálogo auditado tem 420 itens', () => {
  assert.equal(EQUIPMENT.length, 420, 'a auditoria P2-006 cobre o catálogo de 420 itens');
  assert.equal(new Set(EQUIPMENT.map((e) => e.id)).size, EQUIPMENT.length, 'ids repetidos invalidam a auditoria');
});

test('ícones: toda chave declarada em equipment.js existe no mapa de src/ui/icons.js', () => {
  for (const e of EQUIPMENT) {
    assert.equal(typeof e.icon, 'string', `${e.id}: campo icon ausente`);
    assert.ok(e.icon.trim(), `${e.id}: icon vazio`);
    assert.ok(ICONS[e.icon], `${e.id}: icon "${e.icon}" não existe em src/ui/icons.js (cairia no fallback)`);
    assert.equal(typeof ICONS[e.icon], 'string', `${e.id}: icon "${e.icon}" sem desenho SVG`);
    assert.ok(ICONS[e.icon].trim(), `${e.id}: icon "${e.icon}" com desenho vazio`);
    // icon() só alcança o desenho real quando a chave existe no mapa.
    const svg = icon(e.icon);
    assert.ok(svg.startsWith('<svg') && svg.endsWith('</svg>'), `${e.id}: icon() não gerou SVG para "${e.icon}"`);
    assert.ok(svg.includes(ICONS[e.icon]), `${e.id}: icon() não usou o desenho de "${e.icon}" (fallback silencioso)`);
  }
});

test('artes: todo img está declarado no assets/icons/index.json', () => {
  const fora = withArt.filter((e) => !indexed.has(e.img)).map((e) => `${e.id}:${e.img}`);
  assert.deepEqual(fora, [], `itens com img fora do index.json: ${fora.join(', ')}`);
  for (const e of withArt) {
    assert.match(e.img, IMG_PATTERN, `${e.id}: caminho de img fora do padrão (<categoria>/<nome>)`);
  }
});

test('artes: todo img tem arquivo .webp real no disco (nenhum ausente)', () => {
  const ausentes = withArt.filter((e) => !exists(artFile(e.img))).map((e) => `${e.id}:${e.img}.webp`);
  assert.deepEqual(ausentes, [], `artes ausentes no disco: ${ausentes.join(', ')}`);
  for (const e of withArt) {
    assert.ok(statSync(artFile(e.img)).size > 0, `${e.id}: arquivo ${e.img}.webp vazio`);
  }
});

test('artes: index.json e disco são espelhados (sem arte fantasma nem arquivo órfão)', () => {
  const noDisco = new Set();
  for (const cat of readdirSync(iconsRoot)) {
    const dir = join(iconsRoot, cat);
    if (!statSync(dir).isDirectory()) continue;
    for (const file of readdirSync(dir)) {
      if (file.endsWith('.webp')) noDisco.add(indexPath(cat, file.replace(/\.webp$/, '')));
    }
  }
  assert.deepEqual([...indexed].filter((p) => !noDisco.has(p)), [], 'index.json lista arte inexistente no disco');
  assert.deepEqual([...noDisco].filter((p) => !indexed.has(p)), [], 'há .webp no disco fora do index.json');
});

test('ícones genéricos: item sem img usa um ícone válido do mapa (fallback conv existe)', () => {
  assert.ok(ICONS.conv, 'o fallback genérico "conv" precisa existir em src/ui/icons.js');
  assert.equal(typeof ICONS.conv, 'string');
  assert.equal(withoutArt.length, 0, 'todo equipamento deve ter arte dedicada após a geração final');
  for (const e of withoutArt) {
    assert.equal(e.img, undefined, `${e.id}: item sem arte não pode declarar img`);
    assert.ok(ICONS[e.icon], `${e.id}: item sem arte com icon inválido ("${e.icon}")`);
  }
});
