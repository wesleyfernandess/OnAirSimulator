# Auditoria — frente de replay (PR #33) e integração nesta branch

Data: 2026-12-05. Branch de trabalho: `eddy/homologacao-expansao`.
Fonte auditada: `origin/eddy/simulacao-replay` (PR #33), lida **somente leitura**
com `git show origin/eddy/simulacao-replay:<arquivo>` e `git ls-tree`.
Não houve alteração na branch de replay, no PR #33 nem em `simulador-replay/`.
`simulador-replay/` não existe nesta árvore de trabalho (`Test-Path` = `False`).

## 1. Método e separação de responsabilidades

- Documentos lidos: `docs/replay/architecture.md`, `replay-engine.md`,
  `camera-contract.md`, `world-contract.md`, `integrations.md`,
  `qa-report.md`, `third-party-audit.md`, `training.md`, `ENTREGA-FINAL.md`.
- Código lido apenas para contrato: `src/core/constants.js`,
  `src/events/event-bus.js`, `src/cameras/cameras.js`,
  `src/replay/replay-engine.js`, `src/integrations/contracts.js`,
  `src/integrations/adapters.js`, `src/ui/app.js` (visão geral).
- Nenhum código, sprite, fonte ou áudio proprietário da frente foi copiado.
  Os metadados de câmera no adaptador são o contrato documentado (id/label/nome),
  não transformação de câmera nem lógica do motor.
- A frente permanece autônoma: esta entrega adiciona apenas adaptador, host,
  CSS, testes e documentação.

## 2. Inventário de funcionalidades reais da branch de replay

| Área | O que existe de fato | Onde |
| --- | --- | --- |
| Motor canônico | 22 jogadores (11×11) com papéis GK/DEF/MID/FWD, bola com gravidade/quique/atrito, passes, chutes, defesas, gols, faltas e saídas; 30 Hz; PRNG próprio sem `Math.random`/relógio real; quatro cenários (`auto`, `long-goal`, `save`, `counter`). | `simulador-replay/src/world/match.js`, `src/core/rng.js`, `src/core/constants.js` |
| Eventos | Um EventBus com nove tipos (`KICKOFF`, `POSSESSION`, `PASS`, `SHOT`, `SAVE`, `GOAL`, `FOUL`, `OUT`, `MANUAL`); um gol emitido uma única vez. | `src/events/event-bus.js`, `docs/replay/world-contract.md` |
| Snapshot e gravação virtual | `Float32Array` de 147 floats por tick; buffer circular de 30/60/120/180 s (60 s = 1800 quadros ≈ 1,03 MB); eventos fixados (`pinEvent`) sobrevivem à expiração. | `src/recording/ring-buffer.js`, `docs/replay/replay-engine.md` |
| Quatro câmeras | Projeção pinhole independente sobre o **mesmo** snapshot; principal, atrás dos gols e lateral móvel; `__teste__` garante quatro projeções distintas no mesmo tick. Representação 2.5D (jogadores como *billboards*). | `src/cameras/cameras.js`, `src/cameras/renderer.js`, `docs/replay/camera-contract.md` |
| Replay | Players A/B independentes, IN/OUT, timeline de quatro faixas, jog/shuttle, sete velocidades, seek, prepare/goLive, retorno ao vivo sem pausar a partida, playlist em memória. | `src/replay/replay-engine.js`, `docs/replay/replay-engine.md` |
| Comandos do diretor | Comandos em português vinculados ao estado da sessão e registrados em `directorLog`; desconhecidos retornam `ok:false`. | `src/replay/replay-engine.js`, `docs/replay/replay-engine.md` |
| Produção integrada | `producao.html`: switcher de nove fontes (CUT/MIX/DSK/FTB), GC manual/automático, mesa de áudio com faders/mute/clipping simulados, streaming simulado com falhas e recuperação, destino simulado. | `src/production/*`, `src/ui/producao-app.js`, `producao.html` |
| Treinamento | Níveis 1–7 avaliados por ações reais; progresso local (desbloqueio, recorde, playlists de metadados) em `onair-replay-progress-v1`. | `src/training/*`, `docs/replay/training.md` |
| Adaptadores comuns | 15 ações (`CameraSelect` … `GraphicsHide`) e mocks `VmixMock`/`ObsMock`: desconectados por padrão, conexão explícita, autorização, redaction de segredos. | `src/integrations/contracts.js`, `adapters.js`, `integracoes.html` |
| Exportação | Botão **Gravar** usa `MediaRecorder` sobre o canvas do PROGRAM e baixa WebM. | `src/ui/app.js`, `docs/replay/qa-report.md` |
| Identidade visual | Tokens canônicos, logo oficial e Barlow/Barlow Condensed hospedados localmente com licença OFL-1.1 integral. | `assets/fonts/`, `docs/replay/third-party-audit.md` |

## 3. Evidências existentes na branch ( relatadas, não reexecutadas )

O `qa-report.md` e a `ENTREGA-FINAL.md` da branch declaram:

- `node --test tests/replay-*.test.mjs`: **32/32** aprovados; `npm test` na árvore
  isolada da frente: **255/255** aprovados na data da entrega.
- Chromium real: **0 erros de console**, **60 fps** em 1920×1080 e 1366×768 com
  quatro câmeras simultâneas.
- Troca para `cam-3` com replay pausado preservou exatamente `tick 47` e
  `playhead 47.248999...` antes e depois.
- Nível 1 e nível 6: **100/100 APROVADO** pela interface real.
- 30 minutos **simulados** (54.000 ticks): buffer estável em 1800 quadros /
  1034 KB, heap +2,9 MB, evento fixado sobreviveu à expiração.
- 20 capturas em `simulador-replay/evidencias/`, três logs `qa-*.json`,
  `video-gol-quatro-angulos.webm/.mp4`, `video-producao-integrada.webm/.mp4` e
  `video-exportado-pelo-jogo.webm`.

**Limite desta auditoria:** esses números são os documentados pela frente e não
foram reexecutados aqui, porque `simulador-replay/` e os testes `replay-*.test.mjs`
não existem nesta branch. Nenhuma evidência foi inventada nem atribuída a esta
integração. A auditoria foi feita por leitura dos contratos e do código via Git.

## 4. O que é mock / simulado (não é homologação de sistema real)

- **Streaming:** é um estado simulado no navegador; nenhum destino real é
  contactado. Falhas de internet/encoder/quadro perdido são injeções de estado.
- **GC e áudio na produção:** composição e medidores simulados; áudio efetivo é
  oscilador/Web Audio local, não sinal de mesa real.
- **Replay "ISO":** reconstrução de estado a partir de snapshots, não gravação
  de quatro vídeos ISO reais nem arquivo de mídia externo.
- **vMix/OBS:** apenas `VmixMock` e `ObsMock`; `vmix://mock-local` e
  `obs://mock-local` são rótulos, nenhum socket é aberto. Comandos antes da
  conexão explícita falham. **Não é homologação de vMix/OBS reais.**
- **NDI/SRT/RTMP, CasparCG, FlowCG, Stream Deck/MIDI físicos, fontes externas e
  Supabase:** contratos futuros ou não implementados (`docs/replay/integrations.md`).
- **Playlist "Salvar":** persiste metadados dos eventos em `localStorage`; frames
  não são salvos e uma recarga descarta a sessão.
- **Exportação:** WebM gerado pelo navegador; MP4 exige conversão externa (ffmpeg).

## 5. O que falta visualmente / funcionalmente na frente externa

- Seis a oito fontes externas e multiview com entradas reais: documentado como
  contrato futuro; a produção usa nove fontes virtuais do próprio switcher.
- Imagem de replay ISO real (quatro vídeos independentes) e thumbnails de mídia:
  o que existe é reconstrução 2.5D por câmera.
- Motor 3D completo: jogadores são *billboards*; estádio e multidão são
  procedurais estilizados.
- Regras não implementadas: impedimento, cartões, pênaltis, substituições e VAR.
- Desbloqueio/certificação persistentes integrados à carreira oficial do jogo.
- Interface de gateway NDI/SRT/RTMP e de adaptadores reais com credenciais.
- Exportação MP4 direta pelo botão do jogo.
- Incorporação ao portal principal (launcher/navegação), pendente decisão do
  agente integrador.
- Teste de 30 minutos em **tempo real**: feito apenas o equivalente simulado.

## 6. O que depende de integração (e por que não foi feito aqui)

| Dependência | Situação |
| --- | --- |
| Uma única sessão compartilhada entre bancada do jogo e partida da frente | A frente roda sua própria `Match`; a estação roda `createStationSession` a partir da bancada. Hoje são dois estados distintos. Uni-los exige decisão de arquitetura e alteração na frente (fora do escopo permitido). |
| Sincronismo de relógio | `Match.tick` (30 Hz) e `session.clock.elapsed` (ms) precisam de uma origem comum. O adaptador converte, mas não impõe o vínculo. |
| `cameraId` → `sourceId` | As quatro câmeras virtuais não são equipamentos da bancada. `camera:cam-N` só resolve se a sessão tiver uma fonte com esse uid; não é criada fonte falsa. |
| IN/OUT preciso na estação | `replay:mark` guarda um clipe único. O IN/OUT real permanece no motor externo. |
| Velocidade, jog/shuttle, players A/B | Sem equivalente nas estações; não reimplementados. |
| GC/áudio/streaming | Já adaptados por `toStationCommand` para `gc:*`, `audio:*` e `stream:*`, usando `dispatch` existente. Não há novo gerador de caracteres, mixer ou encoder. |
| Carreira/progresso | `onair-replay-progress-v1` é local à frente; integrar com `onair-carreira-v1` depende do dono da carreira. |
| Publicação | Nenhum merge, commit, push ou PR alterado por esta auditoria. |

## 7. Teste automatizado × playtest

| Categoria | O que é | Evidência |
| --- | --- | --- |
| Teste automatizado (Node) | Funções puras com asserções: determinismo, snapshot, buffer, eventos, players, comandos, mocks, estabilidade. | `node --test tests/replay-*.test.mjs` na branch (32/32 documentados); `node --test tests/replay-host.test.mjs` aqui (24/24 executados). |
| Teste de navegador automatizado | Playwright/Chromium real, screenshots, logs `qa-*.json`, FPS, erros de console. É mais próximo de um playtest, mas ainda é roteiro executado por máquina. | Scripts `tools/capture-*.py` na branch; `python tests/e2e/qa_replay_host.py` aqui (19/19 executados). |
| Playtest humano | Jogar a fase/interface, julgar didática, ergonomia e sensação de dificuldade. | **Não há evidência de playtest humano** nos documentos da frente; não deve ser inferido dos scripts. |
| Auditoria de terceiros | Verificação de licenças e execução de candidatos externos na POC. | `docs/replay/third-party-audit.md`; nenhum código copiado. |

## 8. O que esta integração entregou nesta branch

1. `src/data/sports-adapter.js`: contrato puro e determinístico com nonce de
   sessão — `normalizeReplayEvent`, `cameraSourcesFromMatch`, `replayMarkers`,
   `matchClock` e `toStationCommand`.
2. `src/ui/replay-host.js` + `src/ui/replay-host.css`: sonda honesta, estado
   `absent` com link do PR #33, estado `available` sem afirmar integração ativa,
   renderização sem `canvas`/`iframe` e despacho para as estações existentes.
3. `docs/contratos/replay-integracao.md`: esquemas, mapeamentos e limites.
4. `tests/replay-host.test.mjs` e `tests/e2e/qa_replay_host.py`: verificação
   automatizada e de navegador, incluindo GC/áudio/streaming reais via
   `operation-stations.js`.

## 9. Validação executada nesta branch

| Comando | Resultado observado |
| --- | --- |
| `node --test tests/replay-host.test.mjs` | **24/24** aprovados, 0 falhas. |
| `npm test` | **651/651** aprovados, 0 falhas, no momento da validação. A contagem mudou durante a sessão porque outros agentes trabalham na mesma árvore (baseline observado no início: 552; esperado apenas com esta frente: 576). |
| `python tests/e2e/qa_replay_host.py` | **19/19** verificações OK; 0 erros de console; 390 px sem rolagem horizontal. |
| `git status --short --branch` | Branch `eddy/homologacao-expansao`; nenhum arquivo de `simulador-replay/` modificado; nenhum commit/push feito. |

## 10. Limitações explícitas

- A integração real ainda **não está ativa**: não há sessão compartilhada nem
  imagem de replay sendo produzida por este host.
- Não foi possível reexecutar a suíte da branch de replay nesta árvore; números
  da frente são os declarados em seus documentos.
- `applyReplayAction` comprova o despacho e o efeito nas estações, mas não
  substitui a validação com a partida real da PR #33.
- O contador de `npm test` inclui arquivos de outros agentes na árvore
  compartilhada; não é atribuível apenas a esta entrega.
- Nenhum adaptador real (vMix/OBS/NDI/SRT/RTMP), credencial ou destino externo
  foi testado. Nenhuma aprovação de PR foi dada por esta auditoria.
