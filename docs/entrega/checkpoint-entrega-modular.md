# Checkpoint de retomada — entrega modular

Data: 06/12/2026. Última unidade concluída: #47 (Rastreador de Sinal). Nenhuma análise nova foi iniciada nesta sessão; o trabalho foi interrompido por limite real de execução antes de publicar a próxima unidade.

## Estado publicado

- PRs abertos: #30 (índice), #33 (replay), #39–#47.
- Base de todos: `main@8523b0b`. Nenhum merge, deploy ou push direto na main.
- PR #30 contém o índice e a revisão geral.
- Laboratório 3D: `eddy/lab-3d-v2` (atual `f3a29a6`) e tag `preservacao-laboratorio-3d-cc6ffe5`.

## Próxima unidade (executável localmente)

**U07 — Sandbox / Modo Livre** (matriz `pr-split-matrix.json`).

Arquivos de origem no laboratório:
- `src/data/sandbox.js` — estado puro, `freshSandboxState`, `evaluateSandbox`, `SANDBOX`.
- `src/ui/sandbox.js` — modal de entrada/saída.

Adaptação necessária à main:
1. Adicionar as ~15 chaves pt/en/es de `sandbox.*` ao `src/i18n/strings.js` oficial e converter os textos visíveis para `t()`.
2. Adicionar o modal `#sandbox` em `index.html` e um único ponto de acesso ao modo livre (fora do catálogo).
3. Em `app.js`, manter flag `sandboxMode`, trocar `evaluate(CATALOG,S,P)` por `evaluateSandbox(CATALOG,S)` quando ativo, e usar chave de bancada separada para não sobrescrever a campanha.
4. Garantir que nenhuma recompensa de carreira seja gravada no modo sandbox.
5. Testes: `npm test` na árvore materializada + QA funcional de entrada/saída e diagnóstico.
6. Publicar branch temática `eddy/pr-sandbox` via Git plumbing, com SHA testado = publicado.

Dependências: nenhuma das já publicadas é obrigatória; #40 (saves) é compatível e recomendável, mas não bloqueante.

## Bloqueios externos reais

Aprovação/merge do Wesley, credenciais Supabase hospedadas, playtest humano, licenciamento de assets e hardware/vMix/OBS. Nada disso impediu a próxima unidade local.

## Servidores temporários

Todos os servidores HTTP usados nos QAs encerraram por timeout (61952–61958); não há processo residual conhecido. Verificar portas antes de retomar QA.

## Atualização de compatibilidade funcional

Árvore combinada #41→#40→#42→#43→#49 materializada: 166/166 Node, QAs 6/6+5/5+4/4. #44 marcado como substituído por #49. #45 corrigido com commit não destrutivo f9cc647; merge-tree sem conflito e QA 5/5. Servidores temporários encerrados explicitamente. Próxima unidade: U08 Academia.
