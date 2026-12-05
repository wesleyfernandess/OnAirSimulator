# Recompensas, ranking e integridade do servidor

> **Estado honesto:** migrations, RPC e funções existem e são verificadas por testes
> estáticos e por SQL local. Nenhum projeto Supabase hospedado foi criado; OTP
> público, sincronização entre dispositivos e ranking com dados reais seguem sem
> evidência de produção. Este documento descreve o contrato implementado, não
> uma garantia de deploy.

## 1. Autoridade

O navegador envia somente a bancada (`devices`, `cables`), `phase_id` implícito na
partida reservada, versão, chave de idempotência e métricas de processo. Ele
**nunca** envia `stars`, `xp`, `money`, `score`, `result`, `ranking` nem custo.
Campos extras são rejeitados por `unexpected_fields` em `start-run`/`submit-run`.

O `submit-run` reconstrói a partida com o bundle oficial (`_shared`), recalcula
custo, verba, lucro e estrelas e grava `game_runs.result`. Só então chama a RPC
`apply_verified_run(run_id)`.

## 2. Fórmula (espelha `src/engine/graph.js applyResult`)

| Grandeza | Regra |
|---|---|
| `xp` | `max(0, stars - best_stars_anterior) * 100` |
| `money` | `max(0, profit - best_profit_anterior)` somente quando `on_air` |
| `cards` | `1` na primeira vez com 3 estrelas; teto de 3 cartas |
| `best_stars` | `max(stars, best_stars_anterior)` |
| `best_profit` | `max(profit, best_profit_anterior)` quando `on_air` |
| `plays` | `+1` por partida verificada **nova** |
| `score` | `best_stars * 1_000_000 + max(best_profit, 0)` |

Um resultado pior não subtrai XP, dinheiro, cartas nem o melhor da fase. Isso
impede "farm" por repetição.

## 3. Idempotência e concorrência

- `game_runs.idempotency_key` é única por `(user_id, idempotency_key)`; replay de
  `start-run` devolve a mesma partida.
- `game_runs.submit_key` é única por usuário quando preenchida; a atualização de
  submissão usa `where status = 'started'`, então duas abas não gravam duas vezes.
- `apply_verified_run` faz `select ... for update` em `game_runs`, verifica
  `rewards_applied_at` **dentro do lock** e devolve `already_applied` na repetição.
- A migration `0005_rewards_serialization.sql` acrescenta `select ... for update`
  em `career_progress` por `user_id`, serializando duas partidas verificadas do
  mesmo jogador mesmo em fases diferentes. A ordem de travamento é sempre
  `game_runs → career_progress → phase_progress`.
- Duas partidas da mesma fase: a segunda lê o `best_stars`/`best_profit` já
  aplicado e recebe XP/dinheiro/cartas zerados; `plays` incrementa na segunda.
- `0005` também troca `search_path = public` por `search_path = ''` com objetos
  qualificados, mantendo `revoke ... from public, anon, authenticated` e
  `grant execute ... to service_role`.

Teste local: `supabase/tests/rewards.sql` (primeira aplicação + duplicata) e
`supabase/tests/security.sql` (dois usuários, anon, grants, replay e duas
partidas da mesma fase/no mesmo usuário). Concorrência entre duas sessões reais
ainda depende de QA com projeto Supabase.

## 4. anti-cheat: venue e versão

- `submit-run` valida `venue` com a tabela de fases oficial (`ALL_PHASES`) e o
  catálogo (`fixed: true`). Fase sem `venue` usa `['local-tomada', 'local-internet']`.
  Fixo extra fora do venue é rejeitado com `unexpected_venue_equipment` **antes**
  da verificação — o motor sozinho aceitaria a bancada adulterada (teste negativo
  em `tests/supabase-security.test.mjs`).
- `start-run` e `submit-run` comparam `game_versions.catalog_hash` e
  `phases_hash` com `CATALOG_SHA256`/`PHASES_SHA256` do bundle. Divergência =
  `version_mismatch` (409). A versão também precisa existir e estar ativa.
- **Compatibilidade histórica:** linhas de `game_versions` com hash `NULL` (gravadas
  antes do manifest) são aceitas sem checagem. Isso preserva partidas e ambientes
  antigos. Para migrar uma versão para hashes concretos, congele o bundle
  (`node tools/homologacao/build-edge-engine.mjs`) e rode
  `node tools/online/register-game-version.mjs --id <versão>`, aplicando o SQL
  resultante no banco autorizado. Depois disso, qualquer mudança de `src/data`
  sem regeneração do bundle passa a ser rejeitada — o que é a intenção.

## 5. Categorias de ranking e custos

| Categoria | Origem | Custo | Situação |
|---|---|---|---|
| `tecnico` | view pública `public.leaderboard` | `catalog-bill` (preços oficiais do catálogo, calculados no servidor) | disponível como contrato; depende de projeto real |
| `empresarial` | RPC de fechamento financeiro validado no servidor | `finance-closing` (receita, desgaste, margem) | **não disponível**; falha fechada |

O `src/services/rankings.js` expõe `RANKING_CATEGORIES` e `RANKING_COST_MODE`.
A categoria empresarial não tem RPC pública: `fetchLeaderboard` lança
`ranking_category_unavailable` em vez de inventar dados. O score técnico nunca
usa receita/desgaste e o fechamento empresarial nunca entra na tabela de ranking.

`fetchLeaderboard` só consulta a view do Supabase com a chave pública. Não lê
`localStorage`; aceita apenas a origem `supabase-public-leaderboard-view` e
filtra as linhas para as colunas oficiais da projeção. Um campo injetado como
`xp`, `user_id` ou `ranking` pelo cliente/adapter não é devolvido como oficial.

## 6. Limitações

- `metrics.mistakes` é auto-relatado: hoje só pode **reduzir** estrelas, nunca
  aumentar. Sem log de operações reproduzível, a terceira estrela declarada pelo
  cliente não é auditável; a decisão final sobre pontuar `mistakes` no ranking
  público ainda é do responsável (ver `docs/online/README.md` §7).
- `submit-run` roda em Deno; os testes Node cobrem o bundle e um dublê dos guards,
  não a função HTTP real.
- SQL de segurança/recompensas exige Supabase local: se não houver Docker/CLI,
  elas ficam como evidência estática até o QA hospedado.
- Nenhuma chave secreta é gravada neste repositório; `service_role` vive somente
  nos secrets das Edge Functions.
