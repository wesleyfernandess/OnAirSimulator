# Composição local reversível do Sports Engine (PR #33)

Data: 2026-12-05. Branch: `eddy/homologacao-expansao` (iniciada em `b6eeaae`;
o HEAD avançou para `52d4436` por trabalho concorrente de outros agentes na
mesma árvore durante esta entrega). Frente lida **somente leitura** em `D:/DRIVE/IA/antigravity/OnAir/onair-simulacao-replay`
@ `debdcff` (`eddy/simulacao-replay`, PR #33). **Nada foi mesclado, publicado ou
enviado.** A cópia local existe apenas para homologação/exibição.

## 1. O que foi entregue

| Arquivo | Papel |
| --- | --- |
| `integracao-replay/MANIFEST.md` | Proveniência (commit `debdcff`, autoria, licença) e hashes SHA-256 de cada arquivo copiado. |
| `integracao-replay/src/**` | 14 módulos do motor esportivo: `core`, `world`, `cameras`, `recording`, `replay`, `events`, `production`, `audio`, `training`. Árvore relativa preservada, imports inalterados, apenas cabeçalho de proveniência. |
| `src/data/sports-engine-bridge.js` | Contrato `onair.replay.integration/2`, 8 câmeras, `TICK_RATE=30`, uma única partida compartilhada. API pura, sem DOM. |
| `src/ui/sports-demo.js` | `mountSportsDemo({doc,win,host,seed})`: canvas/DOM, multiview, preview/program, GC, replay A/B, playlist, falha/recuperação. Sem login e sem carreira. |
| `tests/sports-engine-bridge.test.mjs` | 26 testes Node (`node:test`). |
| `tests/e2e/qa_sports_engine.py` | 19 verificações em Chromium real, com screenshots em `homologacao/evidencias/`. |

Não foram modificados `index.html`, `app.js`, `extras.js`, `supabase/`, o
worktree da PR #33, nem qualquer outro arquivo fora desta lista (exceto os
artefatos de evidência gerados pelo QA em `homologacao/evidencias/`).

## 2. API da ponte `/2`

```js
import {
  SPORTS_ENGINE_CONTRACT, CAMERA_IDS, TICK_RATE,
  createMatchBridge, tickBridge, subscribe, bridgeStatus, cameraFrame,
  markIn, markOut, prepareReplay, playReplay, putReplayOnAir, returnLive,
  createPlaylistEvent, setLowerThird, toggleLowerThird,
  injectFault, recoverFault, listCameras
} from './src/data/sports-engine-bridge.js';

const bridge = createMatchBridge({ seed: 'demo-local', phaseId: 'demo-local', sport: 'futebol' });
const off = subscribe(bridge, (event) => console.log(event.type, event.tick));
tickBridge(bridge, 1000 / 30);          // dt em ms; 30 Hz; accumulator determinístico
const frame = cameraFrame(bridge, 'cam-3', { width: 640, height: 360 });
frame.render(ctx2d);                    // desenha no canvas 2D injetado
markIn(bridge, 35); markOut(bridge, 95);
prepareReplay(bridge, { goal: true, cameraId: 'cam-3', speed: 0.5 });
playReplay(bridge, { playerId: 'A', speed: 0.5, onAir: true });
returnLive(bridge);
```

- `CAMERA_IDS = cam-1..cam-8`, `TICK_RATE = 30`, `TICK_MS = 1000/30`.
- `bridge.bus`, `bridge.buffer`, `bridge.match`, `bridge.replay`,
  `bridge.switcher`, `bridge.graphics`, `bridge.audio`, `bridge.streaming` são
  **os mesmos objetos** usados por todos os módulos: relógio, placar, 22
  jogadores, bola, eventos e quadros não são duplicados.
- `cameraFrame` devolve projeção, snapshot, timecode e `render(ctx)`; não exige
  DOM na importação.
- O cenário padrão é `long-goal`: gol determinístico no tick 80, útil para
  exibição/teste. Outros cenários da frente (`auto`, `save`, `counter`) também
  são aceitos via `createMatchBridge({ scenario })`.
- `assertContract('onair.replay.integration/1')` **lança `RangeError`**: a
  versão `/1` de `src/data/sports-adapter.js` é contrato de auditoria (fontes
  indisponíveis, nenhuma partida) e não é aceita por esta ponte.

## 3. Conflitos com a homologação

1. **Contrato anterior dizia "não incorporado".** `docs/contratos/replay-integracao.md`
   e `src/ui/replay-host.js` afirmam, com razão, que a frente externa não estava
   nesta branch; o host informa `frente externa não incorporada nesta branch` e
   mantém `integrated: false`. A nova composição **não altera esse host**: ela
   convive com ele como uma frente separada, versionada `/2`, montada sob
   demanda. O host `/1` continua dizendo a verdade sobre o host `/1`.
2. **Nenhum ponto de entrada na aplicação.** `index.html`/`app.js` não foram
   tocados: a demo não aparece na navegação, não cria fase, não mexe em XP,
   nível, dinheiro, carreira ou `onair-*` do `localStorage`. Ela é montada
   explicitamente por um host (console do navegador ou script de QA).
3. **Sem sessão compartilhada com a bancada.** A ponte usa sua própria partida
   local com semente explícita; ela não lê a bancada do jogo e não escreve nela.
   Não há "segundo motor" dentro do mesmo processo: há uma partida por ponte.
4. **Câmeras adicionais.** `buildSources()` da frente só registra `cam-1..cam-4`;
   a ponte acrescenta `cam-5..cam-8` ao switcher **sem editar o módulo copiado**.
5. **Bundle Edge Functions.** `npm test` já tinha 1 falha pré-existente em
   `edge-engine.test.mjs`: `supabase/functions/_shared/manifest.json` não confere
   com `src/engine/graph.js` nem no HEAD (`b1a0c401…`) nem na árvore de trabalho
   (que foi alterada por outro agente durante a execução). Esse bundle usa lista
   fixa de módulos e não inclui nenhum arquivo desta entrega; regenerá-lo
   exigiria editar `supabase/`, fora do escopo autorizado. Todos os demais
   testes passaram na execução documentada.

## 4. Por que não é merge

- PR #33 permanece aberta e pertence à frente `eddy/simulacao-replay`; o Wesley
  revisa e decide a incorporação oficial. Fazer merge/trigger de push aqui
  pularia a revisão e misturaria duas linhas de trabalho em homologação.
- O repositório é **todos os direitos reservados** (`LICENSE`). A cópia é
  interna, creditada em `MANIFEST.md` e no cabeçalho de cada arquivo, e não
  autoriza redistribuição, hospedagem ou publicação.
- A homologação atual é uma linha de estabilização; uma composição experimental
  com canvas e 8 fontes aumentaria risco visual e de performance na versão que
  o Wesley está validando.
- Nenhum `git merge`, `checkout`, `commit` ou `push` foi executado por esta
  frente. O worktree da PR #33 foi apenas lido via `git show HEAD:<arquivo>`.

## 5. Como o Wesley pode avaliar depois

1. Na raiz do repositório, servir os arquivos (módulos ES não abrem via `file://`):
   `python -m http.server 8080`.
2. Abrir `http://127.0.0.1:8080/` e, no console do navegador:

   ```js
   const { mountSportsDemo } = await import('/src/ui/sports-demo.js');
   const h = mountSportsDemo({ doc: document, win: window, host: document.body, seed: 'wesley' });
   // h.pause() / h.resume() / h.tick(33) / h.status() / h.destroy()
   ```

3. Clique em **CORTAR**, **MULTIVIEW**, **IN/OUT**, **PREPARAR**, **NO AR**,
   velocidade **0,5x**, **SALVAR NA PLAYLIST**, **INJETAR FALHA** → **RECUPERAR**
   e **VOLTAR AO VIVO**. O rótulo no topo deixa claro que é demonstração local.
4. Reproduzir o QA completo e as evidências:

   ```
   node --test tests/sports-engine-bridge.test.mjs   # 26/26
   npm test                                          # 827 ok / 1 skip / 1 falha pré-existente (ver §3)
   python tests/e2e/qa_sports_engine.py               # 19/19
   ```

   Evidências: `homologacao/evidencias/sports-engine-demo-desktop.png`,
   `sports-engine-demo-mobile-390.png`, `qa-sports-engine.json`.

5. Para **desfazer** a composição: apagar `integracao-replay/`,
   `src/data/sports-engine-bridge.js`, `src/ui/sports-demo.js`,
   `tests/sports-engine-bridge.test.mjs`, `tests/e2e/qa_sports_engine.py`,
   `docs/entrega/integracao-replay-local.md` e os três arquivos de evidência acima.
   Não há estado persistente, migração ou configuração para reverter.

## 6. Limitações explícitas

- **Não é vMix/OBS real.** Switcher, GC, mesa de áudio e estação de streaming
  são simulações determinísticas em memória. Nenhum socket, NDI, SRT, RTMP,
  dispositivo de captura ou destino externo é contactado. Falha/recuperação
  alteram apenas o estado simulado.
- **Não é vídeo.** As "imagens" das oito câmeras são projeções 2.5D desenhadas
  em canvas a partir do mesmo snapshot (`Float32Array`); não há arquivos de
  vídeo, codec, latência de rede nem sincronização de áudio/vídeo reais. O
  áudio sintético da frente (`audio/synth.js`) foi copiado, mas **não é ativado**
  pela demo (autoplay exige gesto do usuário).
- **Oito fontes são virtuais.** `cam-5..cam-8` são ângulos de projeção
  adicionais sobre a mesma partida, não câmeras físicas nem entradas SDI/HDMI.
- **Demo isolada.** Sem login, sem carreira, sem salvamento, sem integração com
  a bancada e sem entrada na navegação oficial. Não representa a experiência do
  jogador na versão publicada.
- **Escopo de validação.** Os números de `npm test` variam conforme outros
  agentes trabalham na mesma árvore; o registrado aqui é o observado na última
  execução documentada (829 testes, 827 ok, 1 skip, 1 falha pré-existente
  detalhada em §3). As suítes desta entrega são estáveis: 26/26 e 19/19.
- **Sem publicação.** Nenhum deploy, GitHub Pages, push, PR nova ou alteração
  do worktree da PR #33 foi realizada.
