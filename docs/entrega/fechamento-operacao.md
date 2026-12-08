# Fechamento operacional — Frente D (homologação)

**Árvore homologada:** `2aaa12122a5834db565106a1b15029e9e456660e` (`integra`)
**Branch de entrega:** `eddy/pr-operations-validation`, materializada no repositório central sobre
`origin/main` (`8523b0b`) a partir do trabalho preparatório em
`C:/Users/eddyr/AppData/Local/Temp/opencode/closeup/d/OnAirSimulator`; **sem push, merge ou deploy**.
**PRs considerados:** #59 (Sports Engine/Replay), #66 (sessão operacional), #71 (estação de replay),
#77 (browser sources), #91 (ciclo de produção).

**Regra aplicada:** nenhuma estação foi declarada completa apenas por contrato. Onde não há interface
ou montagem jogável, o documento diz explicitamente. Mocks de vMix/OBS **não** foram usados e não são
apresentados como integração real.

## 1. Método e evidência

- Navegador real: Playwright/Chromium 159.0.8154.6, servidor HTTP efêmero em `127.0.0.1`, módulos ES
  carregados por `import()` da própria árvore (`src/data/*.js`, `src/engine/graph.js`).
- Montagens reais: `REFERENCES` de `solutions.js`, `solutions-c4-c6.js` e `solutions-c10-c12.js`.
  Nenhuma bancada foi inventada; as variações negativas são **cópias** da montagem real com um cabo/
  equipamento removido.
- Comandos executados via `dispatch()` real da sessão e via `createReplayStation`, com `Match`,
  `SnapshotRingBuffer`, `ReplayEngine` e `EventBus` reais do Sports Engine.
- Arquivo único de teste: `tests/e2e/qa_operations_journey.py`.
- Evidências: `homologacao/evidencias/qa-operacao-jornada.json`,
  `qa-operacao-app.png`, `qa-operacao-replay-panel.png`, `qa-operacao-30min.json`,
  `qa-operacao-30min.png`, `qa-operacao-30min.log`, `npm-test-operacoes.txt`.

Comandos executados:

```powershell
npm test
python tests/e2e/qa_operations_journey.py
python tests/e2e/qa_operations_journey.py --long-run
```

Resultado curto: **31/31 verificações OK** (ver JSON e log). `npm test`: **580/580**.

## 2. Inventário das estações

Contrato comum da sessão: `onair.operation.stations/1`. Contratos auxiliares:
`onair.replay.station/1` (#71) e `onair.replay.integration/1` (#59/#66). Níveis progressivos: 1–6;
no nível 6 as 7 estações ficam desbloqueadas (`unlockedAt6 = true` para todas).

| Estação | Contrato | Motor (verificado) | Interface | Integração | Funcionamento jogável |
|---|---|---|---|---|---|
| `cortar` | `onair.operation.stations/1` | `createOperation`, `setPreview`, `cut`, `dispatch` | **Ausente**: não existe `operacao/estacoes.html` nem painel de corte em `index.html` | `benchSetup().sources` deriva de `camera`/`slides`/`playback` da bancada | **Sim, no motor**: preview + CUT funcionaram nas 3 produções, tally acompanha o programa; **não** há tela clicável da estação |
| `replay` | `onair.replay.station/1` (+ `onair.replay.integration/1`) | `ReplayEngine`, `Match`, `SnapshotRingBuffer`, `EventBus`, `createReplayStation` | **Parcial**: painel autônomo de replay em `index.html` (`mountSportsReplay`); não há painel da estação de replay | Ponte real com `session`/`setup`/`sources` da bancada; clipe marcado na mesma partida | **Sim**: clipe entrou em preview e CUT do switcher e voltou ao vivo; ver ressalva de `cam-2` abaixo |
| `gc` | `onair.operation.stations/1` | `setGcTemplate`, `setGcField`, `gcTakeIn`, `gcTakeOut`, `gcAudit` | **Ausente** | Exige equipamento com role `graphics` ativo na bancada | **Não nas 3 produções**: nenhuma bancada tem GC ativo (`gcAvailable=false`); o comando é recusado com motivo, sem erro |
| `audio` | `onair.operation.stations/1` | `audioFromBench`, `audioStatus`, fader/mute/solo/master, Web Audio | **Ausente** | Canais derivados de mesa/interface + microfones ativos | **Sim, no motor**: mesa e microfones presentes nas 3 produções; mute/unmute e falha `audio-missing` verificados; sem interface |
| `streaming` | `onair.operation.stations/1` | `streamHealth`, `configureStream`, `injectStreamFault`, `recoverStream` | **Ausente** | Encoder/gravador/backup derivados da bancada | **Sim, no motor** em C6 e C10; em podcast/futsal não há encoder (`no-signal`); ver ressalva de rede física |
| `ptz` | `onair.operation.stations/1` | `ptzFor`, `setPtz`, `ptzPreset`, `ptzFraming` | **Ausente** | Exige câmera com role `camera-ptz` ativa | **Parcial**: funciona em C6 (`cam-ptz`); recusado em podcast e futsal por falta de câmera PTZ |
| `diretor` | `onair.operation.stations/1` | `commandsFromRundown`, `directorCue`, `applyCommand`, `directorContinuity` | **Ausente** | Rundown real do briefing/fase de campanha | **Sim, no motor**: comandos derivados do rundown e `director:cue` aceito nas 3 produções; sem interface |

**Conclusão do inventário:** há contrato e motor consistente para as 7 estações, mas **a interface das
7 estações não está materializada nesta árvore**. O único painel operacional real visível é o de
replay esportivo autônomo; as demais operações são jogáveis apenas por chamada ao motor no navegador,
não por um operador numa tela de estação.

## 3. Três produções com montagem real

| Produção | Fase / montagem | Dispositivos / cabos | Fontes derivadas da bancada | Programa após CUT | Resultado |
|---|---|---|---|---|---|
| Podcast | `f2-podcast` — `REFERENCES['f2-podcast']()` | 20 / 22 | `camera:cam-fixa#6`, `camera:cam-fixa#8`, `slides:notebook#10`, `playback:notebook#10` | `camera:cam-fixa#6` | 4 fontes no ar; áudio pronto; replay/GC/PTZ indisponíveis na bancada |
| Evento corporativo | `c6-treinamento-encoder` — `REFERENCES_C4_C6` | 21 / 23 | `camera:cam-broadcast#7`, `camera:cam-ptz#9`, `slides:notebook#11`, `playback:notebook#11` | `camera:cam-broadcast#7` | 4 fontes no ar; encoder `encoder-sdi#6` ativo; PTZ operável |
| Futebol | `f6-futsal` — `REFERENCES['f6-futsal']()` | 24 / 24 | 3 câmeras `cam-fixa` + `playback:pc#5` | `camera:cam-fixa#7` | 4 fontes no ar; servidor de replay ativo (`servidor-replay#13`) |

Verificações negativas executadas em cada produção:

- **Câmera ausente:** ao remover o dispositivo da cópia da bancada, nenhuma fonte com aquele `uid`
  aparece (`absent.sourceCount = 0`).
- **Câmera desligada:** ao remover apenas o cabo AC, a fonte continua listada, mas com
  `available=false`, motivo `Sem energia`, `preview` recusado e o programa **não** vai para ela
  (program fica na outra câmera). Ou seja, câmera desligada não é fonte jogável.

`f19-futebol` é referenciado em certificações/carreiras, mas **não possui briefing nem solução nesta
árvore**; por isso o futebol homologado aqui é `f6-futsal`, com montagem real existente.

## 4. Replay alimentando o switcher pela mesma partida

Sequência real (sem mock) sobre a montagem `f6-futsal`:

1. CUT numa câmera da bancada e `replay:mark` geram `replay:clip` no switcher
   (`clipOf = camera:cam-fixa#7`, `deviceUid = servidor-replay#13`).
2. `Match` com seed `qa-futebol-d` e cenário `long-goal` avança 260 ticks; cada snapshot é gravado no
   `SnapshotRingBuffer` real. O gols ocorre no tick 80.
3. `createReplayStation({ replay: ReplayEngine, match, buffer, bus, session, setup, sources })`
   executa `MarkIn` no tick 50, `MarkOut` no tick 90 e `ClipCreate` → evento `event-007`
   (`inTick=50`, `outTick=90`, `frameCount=41`) com `buffer.isPinned(event.id)=true`.
4. `engine.prepare('A', event)` coloca o player A em modo `event`; `ReplayPlay` devolve o comando
   `preview:set` com `sourceId=replay:clip` e `then:[cut]`. `dispatch` real leva `replay:clip` ao
   PROGRAM.
5. A fonte entregue ao switcher traz `fromMatch=true`, `matchId=match-001` e
   `deviceUid=servidor-replay#13` — mesma partida e mesmo servidor da bancada. `match.tick` permanece
   260 (nenhum relógio paralelo).
6. `ReplayLive` devolve o programa à câmera anterior (`camera:cam-fixa#7`).

**Ressalva real:** `CameraSelect` do replay usa os IDs canônicos `cam-1..cam-8` (#59) e, para
`cam-2`, gera `preview:set` em `camera:cam-2`, que **não existe** na bancada do futsal; o switcher
recusa esse comando. O clipe em si entra e sai do ar corretamente. Não se deve afirmar integração
completa de seleção de ângulo.

## 5. Falhas, recuperação e redundância

| Cenário | Ação real | Observação |
|---|---|---|
| Perda de energia | Remover todos os cabos AC de uma cópia da bancada F2 | 0 fontes disponíveis, 0 fontes com sinal, preview recusado; motivo `Sem energia` |
| Desconexão | Remover cabo SDI/HDMI da câmera em F6 | Câmera segue `available` (alimentada), mas sai do conjunto `onAir` do grafo e `live=false` |
| Perda de áudio | Mudar todos os canais de mic para mute; injetar `audio-missing` | `audio.onAir=false`; health perde `audioPresent`; `restore-audio` recupera |
| Falha de destino/rede | Remover RJ45 para `local-internet` em C6 | `onAir` cai de 11 equipamentos para 1 (apenas o ponto de internet); **health continua `ready`** (ressalva abaixo) |
| Encoder indisponível | Injetar `encoder` em C6; depois remover energia do encoder | Fault → status `fail`, bitrate 0; `restart-encoder` → `ready`, bitrate 4500; sem energia, `stream.devices.encoder=null` e status `no-signal` |
| Recuperação/redundância | Bancada C10 (`c10-externa-4g`) com modem 4G | `config.backup=true`; `internet` → `fail`, bitrate 0; `switch-backup` → `degraded`, `backupActive=true`, recovered=`[internet]` |

**Ressalvas detectadas (limitações reais, não mocks):**

1. O health do stream **não reage** a cabo RJ45 fisicamente desconectado: ele depende de
   `encoder` + `sourceId` e dos faults injetados. O grafo (`graph.onAir`) detecta a perda; o painel de
   health não. Em C6, a injeção `internet` é recusada porque não há link de backup configurado.
2. Um microfone com fio desconectado continua `available`/`onAir` no motor de áudio
   (`audioFromBench` usa `computeActive`, e o mic não tem entrada obrigatória de sinal). A perda de
   áudio verificável é por mute/fader/master ou pelo fault `audio-missing`.
3. `CameraSelect` do replay não conversa `cam-N` para os UIDs da bancada (ver §4).
4. Em C10 o único link é o modem 4G; o motor marca `backup=true` por ser um equipamento de internet
   não-local. Portanto o teste de "switch-backup" valida a recuperação do motor, **não** uma
   redundância física de dois links. C31 tem dois links, mas sua referência usa equipamentos
   (`cam-ptz-ndi`, `conv-ndi-hdmi`, `switch-rede-poe-8`) ausentes do catálogo desta árvore, então não
   é jogável aqui.

## 6. Teste prolongado real (30 minutos)

**Executado. Não simulado, não acelerado.** Comando:
`python tests/e2e/qa_operations_journey.py --long-run`. A sessão operacional e a partida foram
alimentadas apenas com `delta` real de `requestAnimationFrame`/`performance.now()`; não houve
`tick` com tempo inventado, nem `setTimeout` acelerando o relógio. O navegador permaneceu em primeiro
plano na aplicação real (`index.html`) com o painel de replay aberto.

| Métrica | Resultado real |
|---|---|
| Duração efetiva | **1800,131 s** medidos em Python; **1800,003 s** no navegador (`performance.now`) |
| Relógio da sessão | 1.799.995 ms (diferença < 10 ms do tempo real) |
| Partida | 53.999 ticks a 30 Hz (sem aceleração) |
| Quadros renderizados | 108.005 |
| FPS médio | **60,00** |
| Frame time | média 16,666 ms; p50 16,7 ms; p95 16,7 ms; p99 16,8 ms; máx 16,8 ms |
| Quadros com catch-up limitado | 0 |
| Memória JS (Chromium) | 12,7 MB → 13,4 MB usados; total 27,6 MB; limite 3,76 GB (358 amostras a cada 5 s) |
| Buffer de replay | 1.800 snapshot(s) (capacidade cheia), 60,0 s, 1.058.400 bytes, estável do início ao fim |
| Saúde do stream | `no-signal` durante todo o teste — esperado: a bancada `f6-futsal` não tem encoder (ver §2) |
| Erros de página / console | **0 / 0** |
| Verificações do comando | **33/33 OK** |

O buffer manteve `oldestTick=52200` e `newestTick=53999` ao final, ou seja, janela deslizante de 60 s
sem crescimento de memória. A captura final real está em
`homologacao/evidencias/qa-operacao-30min.png`; os dados completos, as 358 amostras e o log integral
estão em `qa-operacao-30min.json` e `qa-operacao-30min.log`.

Não foi usada capacidade de "acelerar relógio": a duração acima é tempo de parede real. Caso não
houvesse navegador disponível, este documento registraria explicitamente **NÃO EXECUTADO**; foi
executado, com Chromium 159.0.8154.6.

## 7. Capturas e arquivos de evidência

- `homologacao/evidencias/qa-operacao-app.png` — aplicação real em `index.html` (1366×900).
- `homologacao/evidencias/qa-operacao-replay-panel.png` — painel de replay real aberto, com canvas e
  controles do Sports Engine.
- `homologacao/evidencias/qa-operacao-jornada.json` — inventário, três produções, replay e falhas.
- `homologacao/evidencias/qa-operacao-30min.json` — métricas do teste prolongado.
- `homologacao/evidencias/qa-operacao-30min.png` — aplicação ao fim do teste prolongado.
- `homologacao/evidencias/qa-operacao-30min.log` — saída integral do comando prolongado.
- `homologacao/evidencias/npm-test-operacoes.txt` — saída integral de `npm test`.

## 8. Encerramento

- Nenhuma alteração em `app.js`, `graph.js`, `briefings.js` ou `solutions.js`.
- Nenhum push, merge, deploy ou alteração em branches alheias.
- Itens acima são **homologação operacional**, não liberação de novas funcionalidades.
