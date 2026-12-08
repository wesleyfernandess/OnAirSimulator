# Validação — Formação B1–B2 (#64)

- Fases `b1-gravacao` e `b2-reuniao` extraídas de `homologacao/operator.js`, com pt/en/es em todos os textos visíveis.
- Requisitos avaliados pelo mini-DSL já existente em `engine/graph.js`; nenhuma regra de motor nova.
- Soluções de referência `referenceB1`/`referenceB2` registradas em `REFERENCES`; todos os requisitos aprovados e verba respeitada.
- Módulo `src/ui/formation-b1.js` registrado em `onairFormationModules` e expondo `onairB1.open` para o onboarding do #61.
- Sem o hub (#56), o módulo abre direto; com o hub, aparece como opção de formação.

## Evidências

| Verificação | Resultado |
|---|---|
| `npm test` isolado | 167/167 |
| `qa_formation_b1.py` isolado | 9/9 |
| `qa_formation_b1.py` combinado | 10/10 |
| `qa_career_onboarding.py` combinado | 8/8 |
| Árvore combinada `ba70737` (21 PRs) | 254/254 Node, sem conflito |

Servidores temporários 62019–62023 encerrados explicitamente.
