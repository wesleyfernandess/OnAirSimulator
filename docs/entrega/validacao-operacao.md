# Validação — Contrato de sessão operacional (#66)

## Auditoria #59 × #33

| Situação | Recursos |
|---|---|
| Preservados no #59 | partida determinística, câmeras independentes, buffer circular, continuidade temporal, IN/OUT, jog, shuttle, slow motion, players A/B, playlist, retorno ao vivo, sincronização de ângulos |
| Simplificados | renderização 2D integrada ao app principal, sem aplicativo/release separado |
| Ausentes no #59 | exportação, estação de corte, grafismo, áudio, streaming, PTZ, diretor, browser sources e controladores |
| Excluídos intencionalmente | Three.js/WebGL, Supabase, vídeos sintéticos desconectados da partida |

## Evidências

| Verificação | Resultado |
|---|---|
| `npm test` isolado | 168/168 |
| `npm test` combinado (`47ef26f`, 23 PRs) | 265/265 |
| `qa_operation_session.py` isolado / combinado | 7/7 / 7/7 |
| Fontes derivadas da bancada real | 6 fontes da referência F1; nenhuma device fora da bancada |
| Sem energia | fontes deixam de estar `live` |
| Comandos inválidos/estações bloqueadas | recusados com razão, sem exceção |
| Funcionamento sem Sports Engine e sem Replay | confirmado no navegador |

Servidores 62032–62035 encerrados explicitamente.

## Contratos publicados

- `onair.operation.stations/1` — sessão única, relógio, eventos, comandos e tally.
- `onair.replay.integration/1` — adaptador puro entre partida/replay e estações.

## Limitações

Integração efetiva com o Sports Engine 2D e com o replay, estações de grafismo/áudio/streaming/PTZ/diretor, browser sources e controladores dependem dos próximos PRs desta frente. Os textos de estado seguem o vocabulário canônico do módulo até a migração para `strings.js`.
