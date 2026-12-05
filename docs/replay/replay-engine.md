# Motor de replay

Replay **virtual**: em vez de gravar quatro vídeos, o sistema guarda o estado da partida e reconstrói qualquer ângulo histórico. Isso não é gravação ISO de fontes de vídeo reais.

## Buffer circular

| Configuração | Valor |
| --- | --- |
| Taxa | 30 quadros/s |
| Janelas | 30 / 60 / 120 / 180 s |
| Snapshot | 147 floats = 588 bytes |
| 60 s | 1800 quadros = 1.058.400 bytes (~1,03 MB) |
| Estratégia | `Float32Array` + `Int32Array` de ticks, índice circular |

- `push(tick, snapshot)` sobrescreve o quadro mais antigo quando cheio.
- `get(tick)` retorna `null` se o tick expirou; `oldestTick`/`newestTick` definem a janela.
- `pinEvent(eventId, from, to)` copia o intervalo para fora do anel: o lance marcado sobrevive ao avanço da partida ao vivo.
- `getPinned(eventId, tick)` reconstrói qualquer quadro do trecho preservado.

## Players A e B

Cada player possui estado independente:

```
mode: 'live' | 'event'   eventId   inTick / outTick
playhead (em ticks)      cameraId  speed     playing
```

- `prepare(event)` entra em modo `event`, fixa o intervalo no buffer e posiciona o playhead no IN.
- `play/pause/stop/goToIn/goToOut/frameStep/seek/goLive` atuam apenas no player escolhido.
- `step(dtMs)` avança `playhead += dtMs / TICK_MS * speed`. A velocidade é real: a 50%, 300 ms avançam 4,5 quadros.
- Preparar o player B **não** interrompe uma reprodução no player A (teste automatizado).
- `goLive()` retorna o player ao estado ao vivo; `onAir(source)` escolhe `live`, `A` ou `B` como fonte do PROGRAM.

## Timeline e controles

- Quatro faixas sincronizadas, uma por câmera, com eventos e marcadores IN/OUT.
- Arrastar o playhead chama `seek()`: se houver marcas, elas são preservadas; se não houver, usa a janela do buffer.
- Velocidades: 10, 25, 50, 75, 100, 150 e 200%.
- Jog/shuttle: passes de 1 quadro (`←/→`) e de 15 quadros (`≪/≫`).
- Atalhos: espaço, I, O, 1–4, A, B, L, setas.
- Marcação rápida: últimos 5 e 10 segundos geram evento, fixam o trecho e preparam o player A a 50%.

## Comandos do diretor

Implementados e vinculados ao estado da sessão:

| Comando | Ação |
| --- | --- |
| `prepara o gol` | Último `GOAL` preparado no player selecionado |
| `câmera 1..4` | Troca o ângulo do player |
| `outro ângulo` | Avança para a próxima câmera |
| `roda a 50%` / `pode rodar` | Ajusta velocidade quando informada, reproduz e coloca no ar |
| `mais lento` | Reduz para a velocidade inferior disponível |
| `player b` / `segundo replay` | Seleciona o player B |
| `para` | Pausa |
| `volta ao vivo` | Retorno ao vivo |

Comandos não reconhecidos retornam `ok:false` e não alteram estado. Cada comando é registrado em `directorLog` com tick e horário.

## Limitações

- O botão "Rodar playlist" executa a lista em sequência na memória da sessão; "Salvar playlist" persiste apenas metadados dos eventos em `localStorage` (frames não são salvos).
- Não há saída para arquivo de vídeo, NDI, SRT ou RTMP.
- A partida ao vivo continua Avançando durante replay, mas não há áudio simulado nem GC nesta frente.
- Eventos fixados são mantidos em memória; recarregar a página descarta a sessão.
