# Auditoria — banco local (Supabase CLI)

Data: 2026-12-06. Agente 4 (segurança/banco local). Repositório informado: `b6eeaae`;
durante a execução o HEAD local avançou para `52d4436` por trabalho concorrente de outros
agentes. **Nenhum commit/push foi feito por este agente** e nenhum arquivo proibido
(`supabase/migrations/*.sql`, `supabase/functions/**`, `src/**`, `index.html`, worktrees)
foi editado.

## 1. Subida do banco

Não foi necessário `npx supabase init`: o repositório já traz `supabase/config.jsonc` e
o stack local já estava ativo (`docker ps` mostrou `supabase_db_OnAirSimulator`, Kong,
Studio, Auth, Realtime etc.). `npx supabase status` respondeu com DB local em
`127.0.0.1:54322` e API em `127.0.0.1:54321` (chaves locais de demo **não** registradas
nesta auditoria). `npx supabase start` também foi executado explicitamente sobre o stack
já ativo e terminou com exit 0, retornando o status local (nenhum `init`, nenhum arquivo
de configuração novo). Nenhum projeto hospedado foi criado e nenhuma credencial externa
foi usada.

Antes: `supabase_migrations.schema_migrations` continha apenas `0001, 0002, 0003`.

Comando executado:

```
npx supabase migration up
```

Saída:

```
Target: local stack (127.0.0.1:54322)
Applying migration 0004_rewards.sql...
Applying migration 0005_rewards_serialization.sql...
Applying migration 0006_competitive_integrity.sql...
{"applied":[...,"0004_rewards.sql","0005_rewards_serialization.sql","0006_competitive_integrity.sql"],"message":"Migrations applied",...}
```

Depois: `0001, 0002, 0003, 0004, 0005, 0006`. A coluna `leaderboard_entries` passou a
ter `mode`, `difficulty` e `game_version_id`; a PK é
`(season_id, user_id, phase_id, mode, difficulty, game_version_id)`.
`game_runs.difficulty` e `game_versions.legacy` também existem.

Fallback Docker puro (Postgres oficial) **não foi necessário** — a opção primária
funcionou. `psql` não está no PATH do Windows, mas está dentro do container; todos os
comandos SQL usaram `docker exec -i supabase_db_OnAirSimulator psql ...`.

## 2. Concorrência real da migration 0006

Runner: `supabase/tests/security-0006-run.mjs`. Ele abre **duas sessões psql
independentes** no mesmo Postgres e usa uma tabela-barreira para que nenhuma entre na
RPC antes das duas estarem prontas. Cada sessão roda como `service_role` no momento da
chamada. O cenário:

- usuário `a0000004-...-0006` recém-criado, com a linha de `career_progress`
  **apagada de propósito** (A03);
- run `b0000001`: `f1-forum`, `campaign`, `facil`, 3 estrelas, lucro 1000;
- run `b0000002`: `f1-forum`, `campaign`, `profissional`, 2 estrelas, lucro 2000;
- run `b0000003`: `f2-podcast`, `campaign`, `normal`, 2 estrelas, lucro 500 — chamado
  **pelos dois clientes ao mesmo tempo** (mesmo `run_id`);
- run `b0000004`: `f3-culto`, `sandbox`, 3 estrelas, lucro 99999;
- versão competitiva `v9.9.9` com `catalog_hash`/`phases_hash` completos.

Resultado executado (duas rodadas, ambas verdes):

- `SETUP_OK|0|4` — 0 linhas de carreira antes da RPC, 4 partidas verificadas.
- PIDs distintos (evidência de sessões paralelas): `32166`/`32167` na rodada mostrada
  abaixo e `32542`/`32543` na confirmação final; chegadas às barreiras em
  `02:26:18.79` e `02:26:18.80`/`.81`.
- Ordem observada na fase 1: `profissional` aplicou primeiro (XP 200, dinheiro 2000),
  `facil` aplicou depois (XP 100, carta 1, dinheiro 0). Na rodada anterior a ordem foi
  a mesma; o waited-lock serializa, mas a ordem não é contratual.
- Fase 2 (mesmo `run_id`): um cliente recebeu `"applied": true`; o outro recebeu
  `"ok": true, "reason": "already_applied", "applied": false` com o **mesmo** payload de
  recompensas — nenhuma duplicação.
- Sandbox: `{"ok": false, "mode": "sandbox", "reason": "non_competitive_mode"}` —
  sem XP/dinheiro/carta e sem linha de ranking.
- Verificação final: `CONCURRENCY_0006_OK xp=500 money=2500 cards=2 plays=2 ranking_f1=2`.
  O total de cartas é 2 = 1 inicial (linha nova) + 1 conquistada (3 estrelas);
  `money=2500` = `max(1000,2000)` da fase 1 + 500 da fase 2, porque o dinheiro é
  **delta sobre o melhor lucro**, não soma dos lucros. O score da linha `facil` é
  `3002000` (3 estrelas × 1e6 + melhor lucro 2000) e o da `profissional`, `2002000`
  quando ela vai primeiro.

Interpretação: A01–A04 foram **confirmados por execução real**, não apenas por leitura
do SQL. Não houve `apply_failed`, deadlock ou duplicação nas duas rodadas.

### Correções de expectativa durante o teste

Três asserções iniciais estavam erradas e foram corrigidas com base na execução, não no
desejo: `money` é delta (não soma), `cards` nasce com 1 na linha nova, e `score` usa
`bestStars` (a segunda partida herda as 3 estrelas da fase). Isso está registrado nos
comentários dos arquivos de teste.

## 3. Achado de compatibilidade pós-0006 (B-01)

Ao reexecutar os testes SQL antigos, ambos falharam:

```
ERROR: new row for relation "game_versions" violates check constraint "game_versions_competitive_hashes"
DETAIL: Failing row contains (v1.0.0, 1.0.0, null, null, null, t, null, ..., f).
```

Causa: a 0006 marca como `legacy` apenas as linhas que **já existiam** no momento da
migration. Fixtures que inserem `v1.0.0` depois da migration precisam declarar
`legacy = true`. Corrigi **somente os arquivos de teste permitidos**
(`supabase/tests/security.sql` e `supabase/tests/rewards.sql`) para inserir a coluna
`legacy` explicitamente. Não houve mudança de migration, função ou regra de negócio.
Reexecução: `SECURITY_OK xp=600 money=3000 cards=3 plays=2 score=3001000` e
`REWARDS_OK xp=300 money=1000 stars=3 plays=1`.

Impacto operacional: qualquer seed/fixture novo sem hashes deve usar `legacy = true` ou
gravar os dois hashes (o que a ferramenta `tools/online/register-game-version.mjs` já
faz). Isso é uma exigência pretendida da 0006, não um regresso.

## 4. Arquivos entregues

- `supabase/tests/security-0006-setup.sql`
- `supabase/tests/security-0006-client-a.sql`
- `supabase/tests/security-0006-client-b.sql`
- `supabase/tests/security-0006-verify.sql`
- `supabase/tests/security-0006-run.mjs`
- `supabase/tests/security-0006.sql` (teste SQL pronto, sequencial, reverte tudo)
- `supabase/tests/security.sql` e `supabase/tests/rewards.sql` (ajuste de fixture legacy)
- `homologacao/evidencias/banco-local.txt`

## 5. Reprodução

```
npx supabase migration up
node supabase/tests/security-0006-run.mjs
Get-Content supabase/tests/security-0006.sql | docker exec -i supabase_db_OnAirSimulator psql -U postgres -d postgres -v ON_ERROR_STOP=1
Get-Content supabase/tests/security.sql | docker exec -i supabase_db_OnAirSimulator psql -U postgres -d postgres -v ON_ERROR_STOP=1
Get-Content supabase/tests/rewards.sql | docker exec -i supabase_db_OnAirSimulator psql -U postgres -d postgres -v ON_ERROR_STOP=1
```

`node supabase/tests/security-0006-run.mjs` **limpa** os dados de teste ao final
(`DELETE 1`, `DELETE 1`, `DROP TABLE`) e confirma `VERIFY_AND_CLEANUP_OK`.

## 6. Limites

- Não foi testado o caminho completo via Edge Functions hospedadas (JWT real, OTP,
  service role gerenciada): depende de credenciais/projeto autorizado pelo Wesley.
- Não foi executado `supabase db reset` no stack compartilhado, para não destruir dados
  de outros agentes; as migrations pendentes foram aplicadas com `migration up`.
- O `npm test` final da obra pode apresentar falhas em arquivos que outros agentes
  estavam editando ao mesmo tempo (`src/engine/graph.js`, `tests/engine-routing.test.mjs`,
  manifest do bundle). Os testes deste agente e os testes SQL passaram isoladamente.
