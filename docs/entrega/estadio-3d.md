# Estádio 3D sobre o Sports Engine (P4)

Data: 2026-12-06. Entrega isolada, **sem commit/push**, sem tocar em
`index.html`, `app.js`, `extras.js`, `home.js`, `graph.js`, `scene-state.js`,
`scene3d.js`, `studio3d.js`, `integracao-replay/**` ou `sports-engine-bridge.js`.
A partida é a composição determinística local do contrato
`onair.replay.integration/2` (PR #33 @ `debdcff`, não mesclada).

## 1. O que foi entregue

| Arquivo | Papel |
| --- | --- |
| `src/data/sports-3d-adapter.js` | Adaptador puro `onair.sports.3d.adapter/1`: snapshot → primitivas de cena, poses de câmera e reconstrução de replay. |
| `src/ui/stadium3d.js` | `mountStadium3d({doc,win,host,bridge,state,profile})`: estádio WebGL, 8 câmeras, replay, GC/tally, fallback 2D. |
| `src/ui/stadium3d.css` | Estilos escopados `.st3d` (carregados via `<link>` pelo mount). |
| `tests/sports-3d-adapter.test.mjs` | 21 testes Node (`node:test`). |
| `tests/e2e/qa_stadium3d.py` | 23 verificações em Chromium real, com screenshots. |
| `homologacao/evidencias/stadium3d-*.png` | 4 capturas reais do navegador (desktop, replay, 390 px, fallback 2D). |

### API do adaptador

```js
import {
  snapshotToScene, cameraPose, replayPose, applyVisualState,
  cameraSelection, resolveSnapshot, sceneSignature
} from './src/data/sports-3d-adapter.js';

const scene = snapshotToScene(bridge);                 // ao vivo; 22 jogadores + bola + árbitro
const angle = cameraPose(bridge, 'cam-3', { width: 640, height: 360 });
const historical = replayPose(bridge, player.playhead, 'cam-7'); // quadro do buffer/evento
applyVisualState(state, historical);                   // state opcional com update()/applyVisualState()
const selection = cameraSelection(bridge);             // preview/program/onAirCamera/replay
```

- `snapshotToScene(bridge, tick?)` lê `readPlayer/readBall/readMeta` do motor e
  devolve `{ tick, timecode, score, scoreboard, players, ball, referee, events,
  field, source, exact }`. `score`/`scoreboard` são **cópias congeladas**: o
  renderizador nunca escreve em `bridge.match.score`.
- `cameraPose` chama `cameraState` do módulo de câmeras do motor, converte
  x/y/z (comprimento/largura/altura) para espaço WebGL (y = altura) e devolve
  matrizes `viewMatrix`/`projectionMatrix` determinísticas.
- `replayPose` usa `buffer.getPinned(eventId, tick)`, `buffer.get(tick)` e, como
  último recurso, o quadro atual (`exact: false`). Trocar só o `cameraId`
  preserva tick, bola e placar histórico; a partida ao vivo não é pausada.
- Sem `Math.random`/`Date.now`: semente do cenário, tick e índice do jogador
  determinam até a fase da passada/corrida. O árbitro é decorativo e derivado
  do tick; ele não emite eventos.

### Montagem

```js
const { mountStadium3d } = await import('/src/ui/stadium3d.js');
const { createMatchBridge } = await import('/src/data/sports-engine-bridge.js');
const bridge = createMatchBridge({ seed: 'wesley', phaseId: 'demo-local' });
const h = mountStadium3d({ doc: document, win: window, host: document.body, bridge });
// h.tick(33) / h.pause() / h.resume() / h.render() / h.selectCamera('cam-4')
// h.cut() / h.setReplayCamera('cam-3') / h.setSpeed(0.5) / h.prepareReplayScene()
// h.putReplayOnAir() / h.returnLive() / h.toggleGc() / h.setProfile({...})
// h.status() / h.getScene() / h.getReplayView() / h.destroy()
```

Não há entrada na navegação oficial: a montagem é explícita (console ou QA),
sem login, carreira, `localStorage` ou publicação.

## 2. Evidência real vs referência artística

**Evidência real** (capturada por Playwright/Chromium, sem imagem conceitual):

- `stadium3d-desktop.png` — estádio ao vivo, gol no placar, GC e 8 fontes.
- `stadium3d-replay.png` — replay em `cam-3` no programa, placar histórico e
  partida ao vivo seguindo.
- `stadium3d-mobile-390.png` — 390 px sem rolagem horizontal.
- `stadium3d-fallback-2d.png` — `getContext('webgl')` forçado a `null`; o
  renderizador 2D existente (`cameraFrame`) desenha as 8 fontes.

Os números também são reais: 21/21 testes do adaptador, 23/23 verificações de
QA, 8 imagens de câmera distintas no mesmo tick, FPS medido no laço (38–42 em
Chromium headless com SwiftShader), `drawCalls` lidos de `status()`.

**Referência artística** (não é evidência de produto, transmissão ou partida
real): as cores das camisas, a disposição das arquibancadas, o formato de
refletores/bancos/túnel e a malha das redes são escolhas visuais didáticas.
Nenhuma imagem conceitual, render externo, foto ou asset de terceiro foi usado
como captura. O que aparece na tela é geometria primitiva gerada em tempo real
a partir do snapshot determinístico. O rótulo "demonstração local do Sports
Engine" deixa explícito que não é a versão publicada nem vMix/OBS.

## 3. Relação com `scene3d.js` / `scene-state.js`

Esses módulos (entregues por outro agente) descrevem a **vista 3D da bancada/
estúdio** (`mountScene3d`, poses de equipamentos, planta da sala). O estádio é
outro domínio: não reimplementa esse motor nem reutiliza sua cena. O contrato
compartilhado é o bridge `/2`; a integração de estado se dá por
`applyVisualState(state, scene)`, que aceita qualquer objeto com
`update(patch)` ou `applyVisualState(patch)`. `mountStadium3d` também aceita
`profile.engine` com `buildStatic(ctx)` / `buildDynamic(ctx, scene)` para um
provedor de geometria externo (`SCENE3D_CONTRACT = onair.scene3d/1`); sem ele,
usa as primitivas embutidas. Isso mantém a responsabilidade do outro agente
intacta e evita duplicar o motor esportivo.

## 4. Limitações

- **Personagens**: corpo caixa + cabeça esfera + braços/pernas caixa, com
  proporções humanas (~1,85 m). Não há malha esquelética, mocap, IK, expressões
  faciais, números/licenciamento de times nem uniforms oficiais. O árbitro é um objeto
  decorativo com trajetória determinística.
- **Animação/inta**: `idle`, `run`, `kick` e `celebrate` são derivados de
  velocidade, posse de bola e estado do snapshot; a fase é uma senoide do tick.
  Não há interpolação cinematográfica entre estados, física de colisão de
  personagens, suor/sombra projetada nem sincronização labial/audio.
- **Cena**: rede é malha de linhas finas; arquibancada é um bloco por degrau;
  público são *points* coloridos com onda por shader (instanciado em um único
  `drawArrays(POINTS)`), não espectadores 3D. Iluminação é Lambert simples com
  luz direcional, sem sombras, GI, HDR ou reflexos.
- **Renderizador**: WebGL1 (máxima compatibilidade), um único canvas fora da
  árvore de fontes; cada câmera é uma projeção independente da mesma cena.
  Se WebGL falhar, o fallback usa o `cameraFrame` 2D da ponte com o mesmo
  snapshot e placar. Não há vídeo, codec, NDI/SRT/RTMP, áudio real nem rede.
- **Autoridade**: gol/placar/relógio/eventos pertencem ao bridge. O replay é
  reconstrução de estados, não gravação de vídeo; o renderizador nunca altera
  a partida (testes cobrem isso).
- **Escopo**: demonstração isolada; sem entrada na navegação, sem carreira e
  sem publicação. O worktree da PR #33 não foi tocado.

## 5. Performance

- Um upload estático (7434 vértices) + público (3000 pontos) e um upload
  dinâmico por estado (14196 vértices) por quadro; 3 `drawArrays` por fonte,
  10 fontes (programa, preview, 8 tiles).
- Resolução adaptativa: desktop 960×540 (programa), 480×270 (preview),
  320×180 (tiles); mobile 480×270 / 320×180 / 160×90. Fontes não selecionadas
  ficam em resolução menor; a imagem final de cada tile é um blit do canvas
  WebGL compartilhado.
- FPS medido no QA: 38–42 quadros/s em Chromium headless/SwiftShader com a
  página inteira e o multiview abertos; em GPU real deve ser superior (não
  medido aqui, para não inventar evidência).

## 6. Validação executada

```
node --test tests/sports-3d-adapter.test.mjs   # 21/21
npm test                                       # 907: 905 ok, 1 skip, 1 falha alheia (ver abaixo)
python tests/e2e/qa_stadium3d.py               # 23/23
```

A falha de `npm test` foi `tests/context-tools.test.mjs:89` ("mapa explícito
das sete etapas"), causada por trabalho concorrente de outro agente que
acrescentou a ferramenta `ambiente3d`; não envolve nenhum arquivo desta entrega.
Todos os 21 testes do adaptador passaram na suíte completa.

Para desfazer: apagar os seis arquivos da tabela §1 e os quatro PNGs
`stadium3d-*.png`. Não há estado persistente, migração ou configuração.
