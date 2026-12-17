# MASTER-STATUS — Operação OnAirSimulator

Atualizado: 2026-12-17 · Árvore ativa: `OnAirSimulator-campaign` (worktree do PR #88, branch local
`eddy/pr-campaign-integrated`; árvore principal preservada em `OnAirSimulator`).

## Placar verificado

| Indicador | Situação |
|---|---:|
| PRs inventariados | 84 (33 abertos, 25 mergeados, 26 fechados sem merge) |
| PRs homologados no jogo real | 5 (#96, #43, #46, #47, #48) |
| Fases homologadas pela interface | **47/47** (F1-F16, C1-C31) |
| Matriz A–F jogada pela UI | **282/282 cenários base + 47 checagens extras de recuperação de equipamento** = 329/329 |
| Integração combinada | EM ANDAMENTO em branch local `eddy/integracao-combinada` |
| Campanha #88 | correções técnicas concluídas; decisões do Wesley pendentes |

Cobertura automatizada pela interface real (`tests/e2e/qa_ui_matrix.py`): 47/47 fases com solução
correta aprovada (3 estrelas), bancada incompleta falha, equipamento obrigatório ausente falha,
desconexão de cabo essencial falha, recuperação de equipamento e de cabo volta a passar,
persistência/continuidade (reload, bancada, carreira e fase) mantida. Evidência: `qa-ui-matrix.json`.
A avaliação humana de usabilidade não foi feita nesta rodada e não está incluída nesses números.
Somente o desbloqueio da carreira (xp) foi semeado no localStorage; a bancada foi montada pelos
controles da interface (catálogo, clique nas portas, arrasto de posição).

## Correções aplicadas nesta rodada

- Motor `reach` para destinos `internet`/`bonding`: só conta se o sinal de programa chegar pelo cabo
  (C31 backup e C10 4G; sem falso positivo de modem só na energia). Regressão em
  `tests/regressao-campanha-motor.test.mjs`.
- C31 NDI/backup: 5 itens do catálogo da C31 ganharam `img` válida; backup exige 2 destinos com sinal.
- C30 link redundante: `modem-bonding` ganhou role `bonding`; novo requisito `backup` (`reach bonding min 1`).
- C13: requisito `cams` passou a 2 câmeras; referência e alternativa ganharam 2ª câmera e alimentação
  (duas réguas) dentro da verba.
- C15: novo equipamento `pc-jogo` (role `game-pc`, preço 350) e requisito `game-feeds` (`reach game-pc min 4`);
  referência e alternativa usam 4 computadores de jogo.
- F8: requisito `ptz-ctrl` e controlador PTZ cabeado na referência.
- F10: 5º microfone (apresentador) na referência, notas e requisito `mics min 5`.
- UI: agrupamento da tela de fases por capítulo (F1-F7 em Fundamentos), foco devolvido ao fechar
  briefing e no relatório com `isVisible`; focus trap com `position:fixed` (commit anterior);
  desempate de cabos sobrepostos por proximidade (commit anterior); migração de qualquer save
  reconhecido (commit anterior).
- Vocabulário es: `computadora`/`notebook` nos dados (commit `e7ed856`); sem `portátil`/`ordenador`
  nos textos de fase (os nomes "Proyector portátil"/"Generador portátil" descrevem aparelho portátil).
- QA Windows: imports ESM com `Path.as_uri()` nos 7 scripts (commit `5c1937c`).
- Comentário de `src/data/briefings.js` alinhado ao contrato de câmeras operadas (`camera-operator`/PTZ controlada).

## Evidências

- `npm test`: **336/336** no worktree #88.
- Matriz UI Playwright: `tests/e2e/qa_ui_matrix.py` -> `qa-ui-matrix.json`, 47 fases, 0 erros de página.
- Testes anteriores: 322/322 antes desta rodada; os 14 novos são 11 de saves/migração/foco/cabos
  (commits anteriores) e 6 de regressão desta rodada (total 336).

## Decisões reservadas ao Wesley (`WESLEY-DECISIONS.md`)

- Ativar `requires` na progressão (hoje só `minLevel`).
- Curva de níveis C7(10)/C8(12)/C9(14) antes de C6(15).
- Modelo NDI: tipo próprio ponto a ponto x RJ45 via switch (contrato `rede-ndi-dante.md`).
- B1/B2 na campanha e rebalanceamento de verbas (C31 com folga; C15/C16/F12/C18 a ~3% no Profissional).

## Integração combinada

Branch local `eddy/integracao-combinada` criada a partir de HEAD (já contém `origin/main` f82a354).
Contribuições compatíveis são combinadas progressivamente; conflitos e resultado ficam registrados em
`docs/homologacao/INTEGRACAO-COMBINADA.md`. Nada foi enviado ao remoto nem mergeado na main.

## Próxima ação

1. Concluir a integração combinada e rodar `npm test` + matriz UI na branch integrada.
2. Levar as decisões do Wesley consolidadas em `WESLEY-DECISIONS.md`.
