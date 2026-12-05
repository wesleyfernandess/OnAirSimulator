# Sessão supervisionada — auditoria de assets (P2-006)

Você é uma sessão real do supervisor do OnAirSimulator, na branch `eddy/homologacao-expansao`.

## Contexto obrigatório

1. Leia `CLAUDE.md`, `homologacao/checkpoint.json` e `homologacao/backlog.json`.
2. Rode `git status` e `git branch --show-current`.
3. Não troque de branch, não faça merge, não faça push, não abra PR, não rode `git reset --hard`/`git clean`.

## Tarefa única e limitada

Execute somente a tarefa **P2-006 — Auditoria visual e assets específicos**, com escopo de auditoria:

1. Crie `tests/catalog-icons.test.mjs` provando que, para todos os 420 itens:
   - `icon` é uma chave existente em `src/ui/icons.js` (ou no índice usado pelo app);
   - quando `img` existe, o caminho está em `assets/icons/index.json` e o arquivo `.webp` existe no disco;
   - itens sem `img` usam um ícone genérico válido;
   - não há `img` apontando para arquivo ausente.
2. Crie `homologacao/evidencias/assets-audit.md` com a contagem real: itens com arte específica, itens com ícone genérico, arquivos ausentes (deve ser zero) e as famílias que ainda reutilizam arte.
3. Não altere equipamentos, fases, motor, preços, portas ou roles. Não invente screenshots.
4. Rode `npm test` e garanta 100% verde.
5. Faça um commit local com mensagem `test: audita assets e icones do catalogo de 420 itens`.
6. Atualize `homologacao/checkpoint.json` (`lastCommit`, `currentTask`, `nextTask`, `updatedAt`, testes) e marque P2-006 como `VALIDATED` no backlog e no gerador `tools/homologacao/update-backlog.mjs` com evidências.
7. Não marque `done: true`; ainda há tarefas.

## Critério de parada

Se o teste não puder ser escrito sem alterar dados do jogo, pare e registre o bloqueio. Não expanda o escopo.
