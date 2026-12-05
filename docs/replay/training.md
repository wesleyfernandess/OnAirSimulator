# Treinamento e avaliação

A prioridade do Wesley é preservada: montagem e operação básica primeiro; desempenho profissional é complemento, não obstáculo.

## Níveis

| Nível | Foco | Critérios avaliados | Estado |
| --- | --- | --- | --- |
| 1 — Assistido | Uma câmera | Identificar gol, marcar IN/OUT, reproduzir, velocidade, retorno ao vivo | Implementado e aprovado no navegador (100/100) |
| 2 — Iniciante | Duas câmeras | Precisão temporal de IN/OUT cobrindo o lance | Implementado (parcial: duas câmeras disponíveis) |
| 3 — Operador | Quatro câmeras | Troca sincronizada de ângulo | Implementado |
| 4 — Intermediário | Jog/shuttle | Câmera lenta e ≥2 passos de quadro | Implementado |
| 5 — Profissional | Players A/B, diretor | ≥2 preparações, comando atendido | Implementado (sem persistência de carreira) |
| 6 — Broadcast | Até 8 fontes, playlist, falhas | ≥2 eventos salvos + contingência | **Definido, incompleto**: apenas quatro câmeras; sem simulação de falha |
| 7 — Avaliação | Sessão completa | Agregado dos critérios, sem ajuda obrigatória | **Definido, incompleto**: sem unlock/certificação persistida |

Os níveis são selecionáveis livremente para treino; não há XP bloqueante. Desbloqueio por competência e integração com carreira ficam para a integração com o agente principal.

## Métricas implementadas

`engine.actions` registra: `markedIn`, `markedOut`, `played`, `slowMotion`, `speedChanged`, `inTick`, `outTick`, `cameraSwitches`, `returnedLive`, `preparedPlayers`, `directorCommands`, `frameSteps`, `eventsCreated`, além do conjunto `camerasUsed`.

`evaluateLevel()` cruza essas ações com os eventos do barramento e devolve nota 0–100, checks, erros e dicas. A escolha de ângulo **não** é pontuada por número fixo de câmera: o treino considera troca sincronizada e a possibilidade de múltiplos ângulos válidos.

## Erros tratados nas dicas

Perder o início, cortar o final, não usar câmera lenta, não trocar de ângulo e esquecer o retorno ao vivo. Erros como “colocar replay no ar sem comando” e “sobrescrever evento necessário” ainda não são detectados automaticamente — registrados como pendência.

## Relatório

A avaliação exibida na interface mostra nota, checks, dicas e limitações do nível. Resultados não são enviados a servidor; ranking e certificação dependem da camada oficial do jogo.
