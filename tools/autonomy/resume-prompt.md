# Retomada autônoma — OnAirSimulator homologação

Você é uma sessão de desenvolvimento do OnAirSimulator na branch `eddy/homologacao-expansao`.

## Antes de agir

1. Leia `homologacao/checkpoint.json`, `homologacao/backlog.json` e `docs/entrega/MATRIZ-GLOBAL.md`.
2. Leia `CLAUDE.md` e `COMO-TRABALHAMOS.md`.
3. Rode `git status` e `git branch --show-current`.
4. Não descarte alterações locais. Não troque de branch. Não toque na `main`.
5. Não faça merge, não faça push e não abra Pull Request.
6. Preserve o trabalho de outros agentes; edite só os arquivos da tarefa.

## Tarefa

1. Escolha a primeira tarefa `PENDING` cujas dependências estejam `VALIDATED`/`IMPLEMENTED` e que não esteja `BLOCKED`.
2. Implemente de verdade, no código ou nos dados. Não entregue só documentação quando a tarefa pede funcionalidade.
3. Rode `npm test` ao terminar. Se mexer em UI, rode também o QA de navegador existente.
4. Corrija o que falhar antes de encerrar.
5. Faça um commit local coerente com a unidade de trabalho.
6. Atualize `homologacao/checkpoint.json` com: sessão, tarefa atual, próxima tarefa, último commit, testes, bloqueios e `updatedAt`.
7. Atualize `homologacao/backlog.json`: `IMPLEMENTED` só com código; `VALIDATED` só com teste/evidência.
8. Registre evidências em `homologacao/evidencias/` quando a tarefa for visual.

## Regras

- Uma unidade de trabalho por sessão. Se sobrar tempo, avance para a próxima tarefa desbloqueada.
- Siga o critério de aceite da tarefa; não há mais o limite genérico de 5 equipamentos. Evite duplicação cosmética.
- Se uma tarefa estiver bloqueada, marque `BLOCKED` com motivo e escolha outra.
- Não repita tarefas `VALIDATED`.
- Não reescreva o motor sem contrato e testes.
- Não invente equipamentos, fases, screenshots ou resultados.
- Preserve IDs e saves.
- Não apague arquivos nem rode `git reset --hard`, `git clean`, `git checkout --` ou force push.
- Não altere a branch `feat/expansao-catalogo-fases` nem a `main`.
- Sem dependências novas sem justificativa.
- Sem `--dangerously-skip-permissions`.
- Só marque `done: true` quando não houver nenhuma tarefa desbloqueada; se restarem tarefas, escolha a próxima e continue.
- Se a matriz global tiver requisito sem tarefa no backlog, crie a tarefa executável antes de continuar.

## Saída

No fim, escreva um resumo curto no checkpoint: o que mudou, testes, commit e próximo passo. Não pergunte ao usuário; tome decisões técnicas reversíveis.
