# Contrato de integração — frente de replay (PR #33)

Data: 2026-12-05. Branch de trabalho: `eddy/homologacao-expansao`. Frente auditada:
`origin/eddy/simulacao-replay` (PR #33), lida **somente leitura** via `git show`.
Nenhuma alteração na branch de replay, no PR #33 ou em `simulador-replay/`.

## 1. Princípio

**Uma partida, um relógio, um evento.** A frente de replay da PR #33 já possui o
motor esportivo determinístico. Esta integração não o copia, não o reexecuta e
não cria uma segunda partida. Ela apenas converte a produção da frente para o
vocabulário das estações de operação já existentes em
`src/ui/operation-stations.js`.

`simulador-replay/` **não está presente nesta branch**. O host informa isso
explicitamente (`frente externa não incorporada nesta branch`) e aponta para o
PR #33. Detectar arquivos localmente **não** é declarar integração ativa:
`integrated` permanece `false` em ambos os estados do host.

## 2. Arquivos desta frente de integração

| Arquivo | Papel |
| --- | --- |
| `src/data/sports-adapter.js` | Contrato puro: eventos, câmeras, marcadores, relógio e comandos. Sem DOM, sem import, sem motor. |
| `src/ui/replay-host.js` | Sonda de disponibilidade, viewmodel, renderização injetada e despacho para as estações. |
| `src/ui/replay-host.css` | Apresentação com os tokens canônicos do OnAirSimulator. |
| `tests/replay-host.test.mjs` | 24 testes Node (`node:test`), sem navegador. |
| `tests/e2e/qa_replay_host.py` | 19 verificações em Chromium real, com servidor HTTP local temporário. |
| `homologacao/evidencias/replay-audit.md` | Auditoria da frente externa e limites desta integração. |

## 3. Identidade e nonce

- `REPLAY_CONTRACT = 'onair.replay.integration/1'`
- `HOST_CONTRACT = 'onair.replay.host/1'`
- `TICK_RATE = 30`, `TICK_MS = 1000/30`
- `REPLAY_FRONT_PATH = 'simulador-replay/index.html'`
- `REPLAY_PR_URL = 'https://github.com/wesleyfernandess/OnAirSimulator/pull/33'`
- `REPLAY_ABSENT_MESSAGE = 'frente externa não incorporada nesta branch'`

`sessionNonce({ seed, sessionId, salt })` produz `rn-<8 hex>` por FNV-1a. Não há
`Math.random`, `Date.now` ou estado global: a mesma sessão sempre gera o mesmo
nonce; sessões distintas geram ids distintos. Um nonce explícito pode ser
repassado com `{ nonce }`.

## 4. Evento canônico

`normalizeReplayEvent(event, context)` aceita os nove tipos do EventBus da frente
(`KICKOFF`, `POSSESSION`, `PASS`, `SHOT`, `SAVE`, `GOAL`, `FOUL`, `OUT`, `MANUAL`)
e devolve um objeto novo:

```json
{
  "contract": "onair.replay.integration/1",
  "nonce": "rn-xxxxxxxx",
  "matchId": "match-onair-2026",
  "id": "event-003",
  "seq": 0,
  "type": "GOAL",
  "tick": 80,
  "timestampMs": 2667,
  "period": 1,
  "source": "engine",
  "teamId": "blue",
  "playerId": "blue-11",
  "position": { "x": 52.5, "y": 1.1, "z": 0.2 },
  "score": { "blue": 1, "orange": 0 },
  "cameraId": null,
  "speed": null,
  "inTick": null,
  "outTick": null,
  "frameCount": null,
  "name": null,
  "notes": null
}
```

Regras: tipo desconhecido, `null`, string ou array retornam `null`; a entrada
nunca é mutada; `timestampMs`, ticks e coordenadas são números finitos
normalizados; `id` ausente é derivado de `nonce|tipo|tick|seq`.

## 5. Câmeras e relógio

`cameraSourcesFromMatch(match, context)` devolve exatamente quatro fontes ISO
derivadas do contrato de câmeras da frente (`cam-1` principal, `cam-2` gol
direito, `cam-3` gol esquerdo, `cam-4` lateral móvel). Cada fonte usa o formato
das fontes da bancada (`id`, `label`, `kind`, `deviceUid`, `deviceType`,
`deviceName`, `available`, `live`, `ptz`, `reason`) e acrescenta `cameraId`,
`fov`, `follow`, `slot`, `contract` e `nonce`.

- Sem `match.cameras`, `available = false` e `reason = REPLAY_ABSENT_MESSAGE`:
  são descrições de contrato, não sinais ao vivo.
- Com `match.cameras`, `available = true` quando a câmera não estiver desativada.
- `live` é sempre `false`: este adaptador não afirma que o sinal chegou à internet.
- Nenhuma função cria `players`, `ball`, `score` ou snapshot: não existe segunda
  partida.

`matchClock(match, context)` unifica o instante:

| Entrada | Uso |
| --- | --- |
| `match.tick` | Base do timecode `mm:ss:ff` a 30 Hz. |
| `clockMs` / `simTimeMs` / `clock.elapsed` / `elapsedMs` | `elapsedMs` compartilhado com a sessão de estações. |
| `period`, `state`, `score` | Metadados do mesmo instante. |

## 6. Marcadores IN/OUT

`replayMarkers(events, context)` devolve marcadores ordenados por `in.tick`:

- `MANUAL` com `inTick`/`outTick`: usa os ticks exatos gravados pelo operador.
- `GOAL` e demais tipos: janela determinística de 3 s antes (`preRollSeconds`)
  e 2 s depois (`postRollSeconds`), configurável no `context`.
- Cada marcador traz `in` e `out` com `{ tick, ms, timecode }`, `frames`,
  `durationMs`, `cameraId`, `speed`, `eventId` e `id` derivado do nonce.
- Eventos inválidos são ignorados; ids repetidos não duplicam marcadores;
  janelas vazias são corrigidas para um quadro.

## 7. Comandos para as estações

`toStationCommand(action, payload, context)` devolve **um comando** com
`contract`, `nonce`, `action`, `source: 'replay'`, `type` e, quando necessário,
uma sequência em `then`. Ações sem equivalente retornam `null` — nunca é criado
um handler novo.

| Ação da frente | Comando da estação | Observação |
| --- | --- | --- |
| `CameraSelect` | `preview:set` | `sourceId = camera:<cameraId>`; só resolve se a bancada tiver essa fonte. |
| `MarkIn` / `MarkOut` | `replay:mark` | A estação guarda um clipe único; IN/OUT precisos ficam no motor externo. |
| `ReplayPlay` | `preview:set` → `cut` | Usa `replay:clip` da estação. |
| `ReplayStop` / `ReplayLive` | `replay:return` | Retorno ao programa; `stop` puro não existe na estação. |
| `Cut` / `Mix` | `cut` / `take` | Corte e transição já existentes. |
| `GraphicsShow` | `gc:template` → `gc:field`… → `gc:in` | Modelo escolhido por campos ou `payload.template`. |
| `GraphicsHide` | `gc:out` | — |
| `AudioMute` | `audio:mute` | Ação adicional desta integração, não do motor da frente. |
| `AudioFader` | `audio:fader` | Ação adicional desta integração. |
| `StreamFault` | `stream:fault` | Ação adicional desta integração. |
| `StreamRecover` | `stream:recover` | Ação adicional desta integração. |
| `ReplaySpeed`, `Jog`, `Shuttle`, `PlayerA`, `PlayerB` | `null` | Pertencem ao motor externo; não são duplicados. |

`applyReplayAction(session, action, payload, options)` está no host: despacha o
comando e seus `then` na ordem usando o `dispatch` de
`src/ui/operation-stations.js`. O único estado de GC, áudio e streaming é o da
estação existente. O nível do jogador e a existência da fonte continuam sendo
validados por `dispatch`.

## 8. Host e estados

`probeReplayFront({ fetchImpl, baseUrl, path })` faz `GET` e exige uma marca de
identidade (`Sports Engine` ou `simulador-replay/src/`) no corpo. Um `200` de
SPA fallback não é aceito. Erros de rede, `fetch` ausente e URL inválida viram
`absent` sem exceção.

| Estado | Apresentação | `integrated` |
| --- | --- | --- |
| `absent` | `frente externa não incorporada nesta branch` + link para PR #33 | `false` |
| `available` | Frente local detectada + link para abrir a frente e link do PR #33 | `false` |

`renderReplayHost` usa `document` injetado, `textContent` e `setAttribute` — sem
`innerHTML`, sem `canvas` e sem `iframe`. `mountReplayHost` combina sonda,
viewmodel e renderização. CSS é carregado pelo documento, nunca importado pelo JS.

## 9. Validação e limites

Comandos executados nesta branch (resultados em `homologacao/evidencias/replay-audit.md`):

```
node --test tests/replay-host.test.mjs     # 24/24
npm test                                   # 651/651 no momento da validação
python tests/e2e/qa_replay_host.py         # 19/19, 0 erros de console
```

Limites explícitos:

- A frente externa não foi incorporada, mergeada ou reexecutada nesta branch.
- Não há sessão compartilhada real entre a bancada do jogo e a partida da frente;
  `applyReplayAction` adapta comandos, mas não produz imagem de replay.
- `MarkIn`/`MarkOut` na estação não substituem o IN/OUT preciso do motor externo.
- `ReplaySpeed`, jog/shuttle e players A/B não são controláveis pelas estações.
- Adaptadores vMix/OBS da frente são mocks; nenhum destino real é contactado.
- O total de `npm test` varia conforme outros agentes trabalham na mesma árvore;
  o número acima é o observado na execução documentada.
