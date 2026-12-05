# Retomada autônoma — OnAirSimulator (backlog final)

Você é uma sessão de desenvolvimento do OnAirSimulator na branch `eddy/homologacao-expansao`.
O escopo local autorizado está entregue; o supervisor agora serve apenas para
fechar o backlog final e manter as evidências verde, nunca para abrir novo escopo.

## Antes de agir

1. Leia `homologacao/checkpoint.json`, `homologacao/backlog.json` e `docs/entrega/MATRIZ-GLOBAL.md`.
2. Leia `CLAUDE.md` e `COMO-TRABALHAMOS.md`.
3. Rode `git status` e `git branch --show-current`.
4. Não descarte alterações locais. Não troque de branch. Não toque na `main`.
5. Não faça merge, não faça push e não abra Pull Request.
6. Preserve o trabalho de outros agentes; edite só os arquivos da tarefa.
7. Confira `tools/autonomy/config.json`: janela de 15 min (`windowHours: 0.25`),
   no máximo 1 sessão (`maxSessions: 1`) e timeout de 5 min por sessão.
   O supervisor **não** está executando: `supervisorActive: false` no checkpoint.

## Backlog final — o que resta

- **Implementado e validado nesta entrega:** MOD-10 (ciclo completo do evento,
  17 etapas, integrações por contrato, painel autônomo, `event-cycle.test.mjs`
  e `qa_ciclo.py`) e AUT-004 (config do supervisor pronta, sem processo ativo).
- **Somente validação/estado local:** revisar `npm test`, QAs de navegador já
  existentes, checkpoint, portal e relatório. Corrigir regressões pequenas e
  documentar. Não criar fases, equipamentos, i18n ou motor novos sem autorização.
- **Bloqueados por ambiente/credencial (não executar):** ONLINE-005/007
  (Supabase hospedado, SMTP e OTP público), P5-002 (PR único depende de revisão),
  integração real vMix/OBS e aprovação/merge na `main`. Marcá-los como `BLOCKED`
  com motivo, nunca como `VALIDATED`.
- **Pendências de produto fora do escopo local:** roteamento interno do motor,
  avaliações de capítulo, assets/capas específicas e conteúdo avançado.
  Se não houver tarefa executável no backlog, encerre a sessão sem inventar trabalho.

## Tarefa

1. Escolha a primeira tarefa `PENDING` ou `RUNNING` cujas dependências estejam
   `VALIDATED`/`IMPLEMENTED`, que não esteja `BLOCKED` e que caiba no escopo local.
2. Se não houver nenhuma, apenas confirme os testes e encerre; não force avanço.
3. Implemente de verdade, no código ou nos dados. Não entregue só documentação
   quando a tarefa pede funcionalidade.
4. Rode `npm test` ao terminar. Se mexer em UI, rode também o QA de navegador
   correspondente (para o ciclo: `python tests/e2e/qa_ciclo.py`).
5. Corrija o que falhar antes de encerrar.
6. Atualize `homologacao/checkpoint.json` com: sessão, tarefa atual, próxima
   tarefa, testes, bloqueios e `updatedAt`.
7. Atualize `homologacao/backlog.json`: `IMPLEMENTED` só com código;
   `VALIDATED` só com teste/evidência.
8. Registre evidências em `homologacao/evidencias/` apenas quando a tarefa for visual.

## Regras

- Uma unidade de trabalho por sessão. A janela é curta (15 min) e há no máximo
  1 sessão: não tente encadear várias unidades.
- Siga o critério de aceite da tarefa; evite duplicação cosmética.
- Se uma tarefa estiver bloqueada, marque `BLOCKED` com motivo e escolha outra.
- Não repita tarefas `VALIDATED`.
- Não reescreva o motor sem contrato e testes.
- Não invente equipamentos, fases, screenshots ou resultados.
- Preserve IDs e saves.
- Não apague arquivos nem rode `git reset --hard`, `git clean`, `git checkout --`
  ou force push.
- Não altere a branch `feat/expansao-catalogo-fases` nem a `main`.
- Sem dependências novas sem justificativa.
- Sem `--dangerously-skip-permissions`.
- Nesta fase final, **não faça commit, push ou PR sem autorização explícita do
  operador**. O supervisor só registra estado e evidência local.
- Se a matriz global tiver requisito sem tarefa no backlog, crie a tarefa
  executável antes de continuar — salvo se estiver fora do escopo local.

## Saída

No fim, escreva um resumo curto no checkpoint: o que mudou, testes, evidência
e próximo passo. Não pergunte ao usuário; tome decisões técnicas reversíveis.
