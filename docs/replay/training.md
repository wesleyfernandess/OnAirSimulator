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
| 6 — Broadcast | Multiview, 9 fontes, playlist, falhas | Cortes, GC, falha recuperada, ≥2 eventos | **Implementado e aprovado (100/100)** na página de produção; oito fontes externas seguem pendentes |
| 7 — Avaliação | Sessão completa integrada | Agregado dos critérios + transmissão + áudio | **Avaliável na página de produção**; sem unlock/certificação persistida |

Os níveis são selecionáveis livremente para treino; não há XP bloqueante. O desbloqueio por competência, recorde e playlists agora persiste localmente em `onair-replay-progress-v1` (sem conta e sem Supabase). A integração com a carreira oficial do jogo fica para o agente principal.

## Métricas implementadas

`engine.actions` registra: `markedIn`, `markedOut`, `played`, `slowMotion`, `speedChanged`, `inTick`, `outTick`, `cameraSwitches`, `returnedLive`, `preparedPlayers`, `directorCommands`, `frameSteps`, `eventsCreated`, além do conjunto `camerasUsed`.

`evaluateLevel()` cruza essas ações com os eventos do barramento e devolve nota 0–100, checks, erros e dicas. A escolha de ângulo **não** é pontuada por número fixo de câmera: o treino considera troca sincronizada e a possibilidade de múltiplos ângulos válidos.

## Erros tratados nas dicas

Perder o início, cortar o final, não usar câmera lenta, não trocar de ângulo e esquecer o retorno ao vivo. Erros como “colocar replay no ar sem comando” e “sobrescrever evento necessário” ainda não são detectados automaticamente — registrados como pendência.

## Relatório

A avaliação exibida na interface mostra nota, checks, dicas e limitações do nível. Resultados não são enviados a servidor; ranking e certificação dependem da camada oficial do jogo.
