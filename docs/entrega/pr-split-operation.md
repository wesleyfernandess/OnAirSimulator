# Split de PRs — Operação, Gestão e Planejamento (Agente D)

Data: 2026-12-06. Repositório: `D:/DRIVE/IA/antigravity/OnAir/OnAirSimulator`.
Branch auditada: `eddy/homologacao-expansao`. Auditoria **somente leitura**:
nenhum checkout/commit/push, nenhuma edição além deste arquivo.

## 0. Regras deste split

- **2D elegível** = DOM/SVG/Canvas 2D, módulos ES puros, estado em `localStorage`
  ou memória. Não exige WebGL, malha 3D, `scene-state` nem câmera espacial.
- **3D proibido** = `stadium3d*`, `studio3d*`, `sports-3d-adapter.js`,
  `scene-state.js`, `scene3d.js` (e seus CSS/tests/QAs/docs de apoio).
  **Nenhum PR abaixo os inclui.**
- **Mock/draft** = contrato, simulação determinística ou adaptador desconectado;
  nunca pode ser anunciado como vMix/OBS real, replay ISO real ou sync real.
- **Depende de outro PR** = não fecha sozinho; precisa de módulo 2D anterior ou
  da frente externa PR #33.
- PR #33 (`eddy/simulacao-replay` @ `debdcff`) continua **aberto e não mesclado**,
  pertence ao Wesley. Aqui ele é apenas lido/com copiado de forma reversível.

---

## 1. PR #33 — o que contém de fato

Fonte lida via `git ls-tree`/`git show origin/eddy/simulacao-replay`; base
`6051510`, HEAD `debdcff`, divergência documentada de 12 ahead / 54 behind
(`docs/auditoria/technical-audit.md`, achado D07). Diff `6051510..debdcff`:
**85 arquivos, 6.478 inserções, 24 remoções**.

| Área da PR #33 | Conteúdo real | Onde |
|---|---|---|
| Motor canônico | 22 jogadores (11×11), bola com física, passes/chutes/defesas/gols/faltas/saídas, PRNG próprio, 30 Hz, 4 cenários (`auto`, `long-goal`, `save`, `counter`) | `simulador-replay/src/{core,world}/` |
| Eventos e gravação | EventBus com 9 tipos; `Float32Array` de 147 floats/tick; buffer circular 30–180 s com eventos fixados | `src/events/event-bus.js`, `src/recording/ring-buffer.js` |
| Câmeras e render | 4 projeções pinhole sobre o **mesmo snapshot**; renderizador **2.5D em Canvas 2D** (billboards), não 3D | `src/cameras/{cameras,renderer}.js` |
| Replay | Players A/B, IN/OUT, timeline de 4 faixas, jog/shuttle, 7 velocidades, playlist, comandos do diretor, retorno ao vivo | `src/replay/replay-engine.js` |
| Produção | Switcher de 9 fontes, GC, mesa de áudio e streaming **simulados**, falha/recuperação | `src/production/*`, `src/ui/producao-app.js`, `producao.html` |
| Treinamento | Níveis 1–7 por ação real, progresso local `onair-replay-progress-v1` | `src/training/*` |
| Integrações | 15 ações comuns + `VmixMock`/`ObsMock` desconectados por padrão | `src/integrations/*`, `integracoes.html` |
| Exportação | `MediaRecorder` sobre o canvas do PROGRAM → WebM (MP4 exige ffmpeg externo) | `src/ui/app.js` |
| Identidade/evidência | Fontes Barlow OFL-1.1, 20 capturas, `qa-*.json`, vídeos | `simulador-replay/assets/`, `evidencias/` |
| Documentação | 10 contratos em `docs/replay/` | `docs/replay/{architecture, ENTREGA-FINAL, qa-report, …}.md` |
| **Fora do escopo 2D** | Alterações em `supabase/functions/_shared/{index.js,manifest.json,README.md}` e ZIP `release-replay/` | **não replicar** — conflita com o bundle do motor/online |

Evidência **declarada pela frente** (não reexecutada aqui): `npm test` 255/255,
suíte `replay-*` 32/32, Chromium 0 erros/60 fps, 30 min **simulados** (54.000
ticks), nível 6 com 100/100. Ver `homologacao/evidencias/replay-audit.md`.
`simulador-replay/` **não existe** na árvore de homologação.

## 2. O que já existe na homologação (2D)

| Artefato | Papel | Contrato |
|---|---|---|
| `integracao-replay/MANIFEST.md` + `integracao-replay/src/**` (14 módulos: `core`, `world`, `cameras`, `recording`, `replay`, `events`, `production`, `audio`, `training`) | Cópia reversível, somente leitura, de `debdcff`; imports relativos preservados; hashes SHA-256 e cabeçalho de proveniência em cada arquivo | origem PR #33, sem merge |
| `src/data/sports-engine-bridge.js` | Ponte pura: **uma partida**, relógio/placar/jogadores/bola/buffer/switcher/GC/áudio/streaming compartilhados; 8 câmeras (`cam-1..cam-8`) | `onair.replay.integration/2` |
| `src/ui/sports-demo.js` | Demo 2D montável por host: multiview, PGM/PVW, IN/OUT, preparar/NO AR, velocidade 0,5x, playlist, falha/recuperação, `destroy()` | `onair.sports.demo/1` |
| `tests/sports-engine-bridge.test.mjs`, `tests/e2e/qa_sports_engine.py` | 26 testes Node + 19 verificações em Chromium | evidência local real |
| `src/data/sports-adapter.js`, `src/ui/replay-host.{js,css}`, `tests/replay-host.test.mjs`, `tests/e2e/qa_replay_host.py`, `docs/contratos/replay-integracao.md` | Adaptador/host **/1**: eventos, 4 fontes ISO, marcadores, comandos para estações. Sonda honesta; `integrated: false` sempre | `onair.replay.integration/1`, `onair.replay.host/1` |

`/1` e `/2` convivem sem conflito: `/1` é contrato de auditoria e diz que a
frente externa não está incorporada; `/2` é a ponte com a cópia local. Os 8
ângulos de `/2` são projeções adicionais sobre o mesmo snapshot — `cam-5..cam-8`
não são câmeras físicas nem entradas SDI/HDMI.

## 3. Fronteira 2D × 3D (ponto crítico do split)

- O renderizador de `integracao-replay/src/cameras/renderer.js` desenha em
  **Canvas 2D**; a ponte e a demo são, portanto, 2D elegíveis.
- A camada 3D é **posterior e separada**: `src/data/sports-3d-adapter.js` e
  `src/ui/stadium3d.js` consomem a mesma ponte `/2` para gerar malhas/WebGL.
  Ela **não** é pré-requisito de nada 2D — basta não incluí-la.
- `src/ui/extras.js` **importa estaticamente** `scene3d.js`, `scene-state.js`,
  `stadium3d.js`, `sports-3d-adapter` (via `stadium3d`) e `studio3d.js`
  (linhas 23–27). Para um pacote 2D real é obrigatório remover esses imports,
  os handlers `openScene3d/openStadium3d/openStudio3d` (linhas 284–306), os
  botões `bEstadio3d/bCena3d/bEstudio3d` (linhas 360–362) e as entradas de
  `NAV_GROUP` correspondentes — não basta esconder botões.
- `src/ui/context-tools.js` ainda lista `ambiente3d`/`estudio3d` no palco
  `montagem` (linhas 15 e 43–44), e `tests/context-tools.test.mjs:93` afirma
  isso. O doc canônico `docs/entrega/ferramentas-contextuais.md:28` já traz
  apenas 3 ferramentas; o código/teste precisam ser alinhados na versão 2D.
- Não replicar alterações de `supabase/functions/_shared/` da PR #33.

### Lista explícita de NÃO inclusão

`src/ui/stadium3d.js`, `src/ui/stadium3d.css`, `src/ui/studio3d.js`,
`src/ui/studio3d.css`, `src/ui/scene3d.js`, `src/ui/scene3d.css`,
`src/data/sports-3d-adapter.js`, `src/data/scene-state.js`,
`src/data/studio-layout.js` (apoio 3D), `src/data/sports-3d-adapter.test.mjs`
→ `tests/sports-3d-adapter.test.mjs`, `tests/studio3d.test.mjs`,
`tests/scene-state.test.mjs`, `tests/e2e/qa_stadium3d.py`,
`tests/e2e/qa_studio3d.py`, `tests/e2e/qa_scene3d.py`,
`docs/entrega/estadio-3d.md`, `docs/entrega/estudio-3d.md`.

## 4. Domínios auditados

### 4.1 Estações operacionais 2D e fontes/browser sources

- Núcleo puro: `src/ui/operation-stations.js` — `createStationSession`, `dispatch`,
  `sessionResult`, `tick`, relógio/tally/GC/áudio/stream/PTZ/diretor compartilhados;
  fontes derivadas da bancada via `operacao/operacao-core.js`.
- Níveis 1–6 (`iniciacao` → `direcao`) com 7 estações progressivas:
  `cortar`, `replay`, `gc`, `audio`, `streaming`, `ptz`, `diretor`. Nível 6 é o
  usado pela produção jogável/integrada.
- DOM: `operacao/estacoes.{html,css,js}` (abas, Web Audio efetivo opcional,
  injeção de falhas). Fontes: `operacao/fontes.{html,css,js}` lê
  `src/integrations/session-bus.js` e expõe `?source=cam1|cam2|cam3|cam4|
  replayA|replayB|program|preview|gc`.
- Limitação real: Browser Source só compartilha estado na **mesma origem
  http(s)**; `file://`, `about:blank` e origens opacas ficam `isolated`.
  `src/integrations/{adapters,gateway-contract,controllers}.js` são **mock /
  contract-only** (vMix/OBS, gateway loopback, redaction) — nenhum socket aberto.
- Evidência: `tests/operation-stations.test.mjs`, `tests/operation.test.mjs`,
  `tests/integrations.test.mjs`; `qa_operacao.py` 47/47, `qa_estacoes.py` 49/49,
  `qa_integracoes.py` 30/30.

### 4.2 Produção jogável × demonstração

| Artefato | Natureza | Dependência do bridge |
|---|---|---|
| `src/data/production-flow.js` + `src/ui/production-flow.js` | **Demonstração** automática de 17 etapas; usa `sports-adapter.js` (/1), eventos sintéticos e `demo` explícito | **Nenhuma**. Não importa `sports-engine-bridge.js`, não cria partida, não produz imagem de replay |
| `src/data/production-session.js` + `src/ui/production-play.js` | **Jogável**: cada etapa exige ação do jogador, evidência `demo:false` | **Sim, rígida** na forma atual (ver abaixo) |

Acoplamento de `production-session.js`:

- `import { createMatchBridge, tickBridge, bridgeStatus, injectFault, recoverFault }
  from './sports-engine-bridge.js'` (linha 17) — import estático: o módulo não
  carrega sem `integracao-replay/`.
- `configure()` (linhas 181–183) e `ensureRuntime()` (199–201) chamam
  `createMatchBridge` incondicionalmente.
- `operate()` (219–223) chama `tickBridge` e lê `bridgeStatus` para
  program/preview/clock/score/câmeras.
- `handleFault()` (240–241) injeta/recupera falha também na ponte.

**Como entregar sem 3D:** isso já é suficiente — a ponte é Canvas 2D e não
importa `sports-3d-adapter.js`/`stadium3d.js`. Basta excluir a camada 3D.

**Como entregar sem a PR #33 / sem a cópia do motor:** tornar a ponte injetável
(`createProductionSession({ createBridge = null })` ou `{ withBridge: false }`),
respeitando o guard `session.bridge ? … : null` que já existe em `operate()` e
`handleFault()`; `session.match` já tem fallback e `source` detectável. Nesse
modo, a evidência de operação vem só de `operation-stations.js` e os eventos
esportivos de `sports-adapter.js` (/1), sem partida real. A versão atual **não**
faz esse fallback, portanto a ordem do split importa (D-02 antes de D-07) ou
D-07 precisa dessa pequena abstração.

Armazenamento: `production-play.js` salva só progresso compacto
(`onair-producao-jogavel-v1`), evitando o vazamento de +11 MB em 20 aberturas;
`extras.js` usa `setInterval` de 400 ms para sincronizar ferramentas contextuais
e precisa chamar `destroy()` ao trocar de módulo.

### 4.3 Gestão (tudo 2D)

- `src/data/contracts.js`: contratos reproduzíveis, aceitar/recusar/fechar,
  patrimônio (compra/locação/depreciação/inspeção/manutenção preventiva/falha/
  reparo), agenda com conflitos, razão ledger e **eventos simultâneos**
  (`createChallenge`, `allocateSimultaneous`, `applyAllocation`, `detectConflicts`).
- `src/data/crew.js` (contratação, treino, promoção, substituição),
  `src/data/logistics.js` (veículos, carga, custo de deslocamento, devolução),
  `src/ui/production.js` (modal com abas Contratos/Agenda/Patrimônio/Equipe/
  Logística; manutenção e desafio simultâneo dentro dessas abas).
- `src/ui/shop.js` + `src/data/finance.js`: loja (8× diária, mínimo $100),
  inventário `onair-inventario-v1`, caixa da carreira; `src/ui/finance-ui.js`
  mostra receita/despesas/lucro/margem sem mover dinheiro.
- `src/ui/day-panel.js` + `src/data/events.js`: dia do evento (08:00 montagem,
  14:00 programa, desmontagem), 3 velocidades, imprevistos com janela de 30 min.
- Evidência: `tests/management.test.mjs`, `shop.test.mjs`, `finance.test.mjs`,
  `events.test.mjs`, `day-panel.test.mjs`; `qa_gestao.py` 41/41,
  `qa_day_shop.py` 49/49, `qa_finance.py` 8/8.
- Riscos: várias chaves `localStorage` e acoplamento com `onair-carreira-v1`;
  não há backend nem estado oficial — manter rótulo "local/simulado".

### 4.4 Planejamento (tudo 2D)

- `src/data/venues.js`: 11 zonas físicas, `buildVenue`, `venueFromBench`
  (sem inventário paralelo), `distanceBetween`, `cableLengths` com limite por
  tipo, `powerZones`, `venueProblems`, `technicalVisit`/`validateVisit` (9 pontos)
  e exportações `exportDiagram/Bom/CableList/PortMap/Checklist/Contingency`.
- `src/data/presets.js` + `src/ui/plan.js`: presets validados/importáveis e
  painel de planta; `src/ui/comparator.js`: `compareSolutions`/`mountComparator`,
  com soluções de referência só após a fase concluir (anti-spoiler).
- `src/data/rehearsal.js` + `src/ui/rehearsal-panel.js`: ensaio de estabilidade;
  `src/data/event-cycle.js` + `src/ui/event-cycle.js`: 17 etapas do ciclo com
  links de evidência (`LINK_CONTRACTS`) para visita, bancada, ensaio, operação,
  financeiro e avaliação.
- Evidência: `tests/planning.test.mjs`, `event-cycle.test.mjs`,
  `rehearsal.test.mjs`; `qa_planejamento.py` 42/42, `qa_ciclo.py` 30/30,
  `qa_rehearsal.py`.
- Limitação: planta esquemática, **sem arraste na planta** nesta entrega.

### 4.5 Ciclo/ferramentas contextuais — como não virar 17 botões

O ciclo tem **17 passos**, mas a UI não deve ter 17 botões. A solução já
contratada em `src/ui/context-tools.js` (`onair.context.tools/1`):

1. `STEP_TO_STAGE` mapeia os 17 passos para **7 etapas** por slug normalizado
   (briefing / planejamento / montagem / ensaio / operação / falhas /
   encerramento).
2. Cada etapa expõe no máximo **3 botões visíveis**; `operacao` tem 4 no mapa e
   usa o paginador "Mais ferramentas (1)" para alternar para `direcao`.
3. O módulo **não importa** os outros módulos: apenas delega
   `onAction(toolId, payload)`; `extras.js:contextAction()` faz a ponte.
4. `production-play` chama `tools.setStep(step.id)` quando a etapa muda, então o
   painel acompanha o ciclo sem criar entrada nova na navegação.
5. A home já reduz o menu a **5 áreas** + 5 secundários; IDs legados
   (`bPlanta`, `bCiclo`, …) ficam como aliases internos até os QAs migrarem.
6. Na versão 2D, remover `ambiente3d`/`estudio3d` do mapa e atualizar
   `tests/context-tools.test.mjs` — a doc já descreve o mapa sem 3D.

Evidência: `tests/context-tools.test.mjs` 14/14, `qa_context_tools.py` 32/32,
`qa_home_ia.py` 39/39, `qa_home.py` 33/33.

## 5. Classificação rápida

| Classe | Itens |
|---|---|
| **2D elegível** | Estações + fontes; ponte `/2`, demo esportiva e host `/1`; produção integrada e jogável; gestão; planejamento; ciclo; ferramentas contextuais; home/navegação |
| **3D excluído** | Lista integral da §3 — nenhum PR abaixo toca nesses arquivos |
| **Mock/draft** | `sports-adapter.js` (`live:false`, `integrated:false`), `replay-host.js`, adaptadores vMix/OBS, gateway contract-only, streaming/GC/áudio simulados, replay por reconstrução (não ISO), produção-demo com eventos sintéticos, `integracao-replay/` como cópia de homologação (não redistribuir) |
| **Depende de outro PR / externo** | D-04/D-05 → D-01; D-03 → D-02; D-07 → D-06; D-09 → D-06/D-08; D-10 → D-01/D-04/D-06/D-08/D-09; D-11 → D-02 (ou abstração de ponte) + D-01/D-06/D-08/D-09; D-12 → todos os anteriores; D-02 → PR #33 (somente leitura) |

## 6. PRs propostos

Ordem = sequência recomendada; itens com a mesma ordem podem ser paralelos.

| ID | Arquivos (escopo) | Dependências | Título sugerido | Maturidade / evidência | Riscos | Ordem |
|---|---|---|---|---|---|---|
| **D-01** | `src/ui/operation-stations.js`, `operacao/operacao-core.js`, `operacao/estacoes.{html,css,js}`, `tests/operation-stations.test.mjs`, `tests/operation.test.mjs`, `tests/e2e/qa_operacao.py`, `tests/e2e/qa_estacoes.py` | Nenhuma (base do motor de sinal) | `Operação 2D: sete estações progressivas e sessão compartilhada` | **Validado** — Node + `qa_operacao` 47/47, `qa_estacoes` 49/49 | Web Audio efetivo é opcional; níveis 5–6 mudam carga cognitiva; sem vMix/OBS real | 1 |
| **D-02** | `integracao-replay/MANIFEST.md`, `integracao-replay/src/**`, `src/data/sports-engine-bridge.js`, `tests/sports-engine-bridge.test.mjs`, `tests/e2e/qa_sports_engine.py`, `docs/entrega/integracao-replay-local.md` | PR #33 @ `debdcff` (**somente leitura**) | `Sports Engine 2D local: cópia reversível e ponte onair.replay.integration/2` | **Validado local** — 26/26 Node + 19/19 Chromium | Licença "todos os direitos reservados" e PR #33 não mesclado; manter MANIFEST/hashes; 8 câmeras são virtuais; **não** incluir `supabase/functions/_shared` da frente | 2 |
| **D-03** | `src/ui/sports-demo.js`, `tests/e2e/qa_sports_engine.py` (parte de UI) | D-02 | `Demo esportiva 2D: multiview, replay A/B, GC e playlist` | **Validado** — QA 19/19, `destroy()` sem vazamento | Não é vídeo nem vMix/OBS; rótulo de demonstração obrigatório; sem entrada oficial na nav sem D-12 | 3 |
| **D-04** | `src/data/sports-adapter.js`, `src/ui/replay-host.{js,css}`, `tests/replay-host.test.mjs`, `tests/e2e/qa_replay_host.py`, `docs/contratos/replay-integracao.md`, `homologacao/evidencias/replay-audit.md` | D-01 (`dispatch`) | `Replay /1: adaptador contratual e host honesto para as estações` | **Validado** — 24/24 Node + 19/19 QA | `integrated:false` sempre; `replay:mark` não substitui IN/OUT real; `ReplaySpeed`/jog/players A/B sem equivalente | 2 |
| **D-05** | `src/integrations/session-bus.js`, `src/integrations/{adapters,controllers,gateway-contract}.js`, `operacao/fontes.{html,css,js}`, `tests/integrations.test.mjs`, `tests/e2e/qa_integracoes.py`, `docs/contratos/integracoes-externas.md` | D-01 para estado real (contrato é autônomo) | `Fontes/browser sources 2D e barramento de sessão (mock)` | **Validado como mock** — 30/30 QA | Browser Source herda contexto só na mesma origem; gateway `contract-only`; **nenhum** socket/credencial real | 2 |
| **D-06** | `src/data/contracts.js`, `src/data/crew.js`, `src/data/logistics.js`, `src/ui/production.js`, `tests/management.test.mjs` | Nenhuma | `Gestão 2D: contratos, patrimônio, agenda, equipe, logística, manutenção e eventos simultâneos` | **Validado** — Node + `qa_gestao` 41/41 | Estado local; chaves `onair-produtora-v1` / legadas; manutenção e simultâneos vivem dentro das abas, não em botões novos | 2 |
| **D-07** | `src/ui/shop.js`, `src/data/finance.js`, `src/ui/finance-ui.js`, `src/ui/day-panel.js`, `src/data/events.js`, `tests/{shop,finance,events,day-panel}.test.mjs`, `tests/e2e/qa_day_shop.py`, `tests/e2e/qa_finance.py` | D-06 (caixa/patrimônio) | `Loja, financeiro e dia do evento 2D` | **Validado** — `qa_day_shop` 49/49 + `qa_finance` 8/8 | Compra mexe no caixa da carreira; não mudar regra de preço 8×; finanças não são oficiais (sem Supabase) | 3 |
| **D-08** | `src/data/venues.js`, `src/data/presets.js`, `src/ui/plan.js`, `src/ui/comparator.js`, `tests/planning.test.mjs`, `tests/e2e/qa_planejamento.py` | Nenhuma | `Planejamento 2D: planta, visita técnica, documentação, presets e comparador` | **Validado** — Node + 42/42 QA | Planta sem arraste; comparador só libera referência após fase concluída | 2 |
| **D-09** | `src/data/event-cycle.js`, `src/ui/event-cycle.js`, `src/data/rehearsal.js`, `src/ui/rehearsal-panel.js`, `tests/{event-cycle,rehearsal}.test.mjs`, `tests/e2e/qa_ciclo.py`, `tests/e2e/qa_rehearsal.py` | D-06/D-08 para links de evidência | `Ciclo do evento 2D e ensaio: 17 etapas com evidências reais` | **Validado** — `qa_ciclo` 30/30 + QA de ensaio | Etapas opcionais podem ser puladas; links dependem de módulos de evidência; imprevistos de ensaio ≠ SOS | 3 |
| **D-10** | `src/data/production-flow.js`, `src/ui/production-flow.js`, `tests/production-flow.test.mjs`, `tests/e2e/qa_producao_integrada.py`, `docs/entrega/producao-integrada.md` | D-01, D-04, D-06, D-08, D-09 | `Produção integrada 2D (demonstração de 17 etapas)` | **Validado** — Node + 10/10 QA; **sem dependência do bridge** | Demo marcada; eventos sintéticos; não anunciar vMix/OBS real nem replay ISO | 4 |
| **D-11** | `src/data/production-session.js`, `src/ui/production-play.js`, `tests/production-play.test.mjs`, `tests/e2e/qa_producao_jogavel.py`, `tests/e2e/qa_30min.py` | D-02 (ponte) **ou** abstração injetável; D-01, D-06, D-08, D-09 | `Produção jogável 2D: 17 etapas executadas pelo jogador` | **Validado** — Node + 6/6 QA + teste real de 30 min (1801,4 s, 767 ações, 61 fps, heap +0,27 MB) | Import estático da ponte (§4.2); compact storage; `setInterval` do host precisa de `destroy()` | 5 |
| **D-12** | `src/ui/context-tools.{js,css}`, `src/ui/home.{js,css}`, `src/ui/route.js`, `src/ui/extras.js`, `tests/context-tools.test.mjs`, `tests/{e2e/qa_context_tools,qa_home,qa_home_ia,qa_navegacao_a1}.py`, docs `ferramentas-contextuais.md`, `migracao-navegacao.md`, `ia-nova.md`, `home-redesign.md` | Todos os anteriores (destinos de `onAction`) | `Navegação em cinco áreas e ferramentas contextuais 2D (≤3 botões)` | **Validado** — 14/14 Node, 32/32 + 39/39 + 33/33 QA | `extras.js` ainda importa 3D (§3) e o teste ainda espera ferramentas 3D; IDs legados sustentam QAs antigos; `phaseId` sozinho não resolve etapa | 6 |

**Fora do split (não entregar como PR 2D):**

| ID | Assunto | Situação |
|---|---|---|
| X-01 | Merge/cherry-pick da PR #33 na árvore | **Bloqueado** — decisão do Wesley; cópia reversível já cobre a exibição local |
| X-02 | Integração real bancada ↔ partida PR #33 (uma sessão, `cameraId`→`sourceId`, IN/OUT preciso, carreira) | **Bloqueado** — exige alteração na frente externa e contrato de relógio |
| X-03 | Camada 3D (`stadium3d*`, `studio3d*`, `sports-3d-adapter.js`, `scene-state.js`, `scene3d.js`) | **Excluída** por decisão deste split |
| X-04 | Adaptadores vMix/OBS reais, NDI/SRT/RTMP, gateway em execução, Supabase hospedado | **Mock/fundação** — sem credenciais, rede destino ou projeto autorizado |

## 7. Ordem e grafo

```
D-01 (estação) ──┬──> D-04 (replay /1) ──┐
                 └──> D-05 (fontes)      │
PR #33 ─> D-02 (ponte /2) ─> D-03 (demo)│
                                          ├─> D-10 (demo produção) ─┐
D-06 (gestão) ─> D-07 (loja/financeiro/dia)                        │
D-08 (planta) ─> D-09 (ciclo/ensaio) ──────────────────────────────┤
D-02 ───────────────────────────────────────────────────────────────┴─> D-11 (produção jogável)
todos ──> D-12 (navegação/contextual, varredura final de 3D)
```

D-01 é a base (ordem 1). Paralelos naturais: D-02/D-04/D-05/D-06/D-08
(ordem 2) e D-03/D-07/D-09 (ordem 3). D-12 por último, porque é a camada que
remove os imports 3D e liga `onAction` aos módulos já entregues.

## 8. Evidência empírica desta auditoria

Comando executado na árvore atual (somente leitura, sem escrita de artefatos):

```
node --test tests/sports-engine-bridge.test.mjs tests/production-play.test.mjs \
  tests/production-flow.test.mjs tests/operation-stations.test.mjs \
  tests/context-tools.test.mjs tests/management.test.mjs tests/planning.test.mjs \
  tests/replay-host.test.mjs
→ 154 testes, 154 pass, 0 fail (268 ms)
```

Isso confirma que a cadeia 2D (ponte, produção jogável/demo, estações,
contexto, gestão, planejamento e replay /1) carrega e passa **sem** os módulos
3D. Os números de QA de navegador citados são os registrados em
`docs/entrega/PR-UNICO.md` e nos docs de entrega individuais; não foram
reexecutados nesta auditoria.

## 9. Critérios de aceite do split

1. Nenhum PR contém arquivos da lista da §3; `grep` por `stadium3d|studio3d|
   sports-3d-adapter|scene-state|scene3d` nos PRs 2D retorna apenas menções
   em documentação de exclusão.
2. `npm test` verde em cada PR (a falha pré-existente de `edge-engine.test.mjs`
   é de bundle Supabase, fora deste escopo e não deve ser "corrigida" com
   alterações da PR #33).
3. Demo esportiva e produção-demo rotuladas; nenhuma afirmação de vMix/OBS real,
   replay ISO real ou sync entre dispositivos.
4. Host `/1` mantém `integrated:false`; ponte `/2` mantém proveniência
   `debdcff` e MANIFEST com hashes.
5. Ferramentas contextuais mostram ≤3 botões, sem entradas 3D, e o painel
   acompanha `currentStep()` da produção jogável.
6. Gestão e planejamento permanecem locais e determinísticos por semente;
   nenhuma chave de API ou credencial é introduzida.
