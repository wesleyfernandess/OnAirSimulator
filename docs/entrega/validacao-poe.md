# Validação — Semântica PoE (#67)

## Contrato

`onair.power.poe/1` — módulo puro em `src/data/poe.js`, sem DOM, sem segundo motor e sem alteração de `graph.js`, `ports.js`, saves ou catálogo.

| Classificação | Tipos |
|---|---|
| Alimentação | `poe`, `phantom`, `ac`, `pilha` |
| Controle | `dmx`, `tally`, `intercom`, `genlock`, `timecode` |
| Dados | `rj45`, `ndi`, `fiber` |
| Sinal de programa | demais tipos |

## Casos cobertos

| Cenário | Resultado |
|---|---|
| Switch sem PoE | nenhuma alimentação remota; problema `wrong-source` |
| Switch com PoE + equipamento compatível | alimentado, `ok=true` |
| Uma saída para dois consumidores | problema `budget`, apenas um alimentado |
| Cabo PoE desconectado | nenhum consumidor alimentado |
| Switch sem energia própria | problema `source-off`, nenhum alimentado |
| Dados sem energia remota | `poeDataPaths` mantém os cabos de rede, enquanto `poePowerState` não alimenta |

Mensagens de problema em pt/en/es.

## Evidências

| Verificação | Resultado |
|---|---|
| `npm test` isolado | 168/168 |
| `npm test` combinado (`f6e4edc`, 24 PRs) | 271/271 |
| `qa_poe.py` isolado | 5/5 (Academia #54 ausente na base) |
| `qa_poe.py` combinado | 6/6, incluindo exercício `ptz-poe-ndi` preservado |

Servidores 62036–62044 encerrados explicitamente.

## Limitações

Não há simulação de watts, negociação PoE ou orçamento comercial. O "orçamento" é a contagem de saídas fisicamente disponíveis, declarada como abstração pedagógica. Consumidores PoE reais chegam com o catálogo profissional; os testes usam catálogo mínimo explícito.
