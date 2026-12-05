# Supabase local — schema online do OnAirSimulator

Este documento descreve a **fundação local** do backend do OnAirSimulator. Nada aqui cria
projeto hospedado, cobra plano, envia e-mail ou usa credenciais reais. O jogo continua
funcionando 100% estático e offline; o schema é a base para ranking, turmas e sincronização
futura.

## O que está implementado localmente

- `supabase/migrations/0001_initial.sql`: tabelas, constraints, FKs, índices, validação
  JSONB, timestamps de servidor, triggers de `updated_at` e provisionamento de perfil.
- `supabase/migrations/0002_rls.sql`: RLS em todas as tabelas, policies de isolamento,
  grants mínimos e a view pública `public.leaderboard`.
- `supabase/functions/start-run/index.ts`: autenticação, validação de payload/versão e
  criação idempotente de partida.
- `supabase/functions/submit-run/index.ts`: autenticação, propriedade da partida, validação
  de payload/bancada, versão, expiração e idempotência da submissão.
- `tests/supabase.test.mjs`: verificação estática dos arquivos acima.

## O que depende de Supabase local ou hospedado

Estes itens **não** foram executados nesta tarefa e precisam de um ambiente Supabase:

- `supabase init` para gerar `supabase/config.toml` (não versionado neste lote).
- `supabase start` e `supabase db reset` para aplicar as migrations num Postgres local.
- `supabase functions serve` para rodar as Edge Functions localmente.
- Deploy das functions (`supabase functions deploy start-run` e `submit-run`).
- Configuração de secrets `SUPABASE_URL`, `SUPABASE_ANON_KEY` e
  `SUPABASE_SERVICE_ROLE_KEY` no ambiente local/hospedado. Nenhum valor real está no
  repositório.
- Auth real: provedores, templates, rate limit, CAPTCHA, domínio de redirect e SMTP.

## Modelo de autoridade

| Dado | Quem escreve | Quem lê |
|---|---|---|
| Perfil público (`display_name`, avatar, locale) | dono, via colunas permitidas | dono; ranking via view |
| XP, dinheiro, cartas, cargo | servidor (`service_role` / Edge Function) | dono |
| Progresso de fase/modo | servidor | dono |
| Bancada salva / design | dono | dono |
| Partida (`game_runs`) | servidor | dono |
| Ranking (`leaderboard_entries`) | servidor | público, só pela view |
| Conquistas do jogador | servidor | dono |
| Definições (versões, temporadas, conquistas, desafios) | administração | público, somente leitura |
| Turmas | dono da turma (professor) | dono e membros |
| Denúncias | autor | autor; triagem no servidor |

O cliente nunca recebe permissão de `insert`/`update` em `career_progress`,
`phase_progress`, `game_runs`, `leaderboard_entries` nem `player_achievements`. A única
exceção de escrita de progresso é a service role usada pelas Edge Functions.

## Tabelas centrais

### `profiles`
- `id uuid` PK, FK para `auth.users(id)` com `on delete cascade`.
- `handle text` único, minúsculo, 3–24 caracteres (`^[a-z0-9_]{3,24}$`).
- `display_name`, `avatar_key`, `locale` (`pt-BR`, `en`, `es`).
- `created_at`/`updated_at` com `now()` no servidor.
- Trigger `handle_new_user` cria perfil e carreira no primeiro login, sem usar e-mail.

### `career_progress`
- Uma linha por usuário (`user_id` PK).
- `xp` (>= 0), `money` (>= 0), `cards` (0–3), `role`, `version`.
- `level` é coluna gerada: `floor(xp / 250) + 1`, igual ao motor local.
- Escrita exclusiva do servidor.

### `phase_progress`
- PK `(user_id, phase_id)`.
- `best_stars` (0–3), `best_profit`, `plays`, `first_cleared_at`, `last_played_at`.
- Escrita exclusiva do servidor.

### `bench_saves`
- PK `(user_id, phase_id)`.
- `bench jsonb` validado por `public.is_valid_bench`: objeto com `devices[]` e `cables[]`,
  limites de 200 equipamentos e 600 cabos, tipos corretos e tamanho máximo de 256 KiB.
- `schema_version`, `is_public`.
- O jogador pode criar/editar/apagar a própria bancada.

### `mode_progress`
- PK `(user_id, mode, item_id)`.
- `mode` em `campaign`, `sandbox`, `academy`, `sos`.
- `state jsonb` opaco validado como objeto limitado.
- Leitura do dono; escrita oficial fica no servidor.

### `game_versions`
- `id text` no formato de versão (`v0.6.0`, `1.2.3`).
- `engine_version`, `catalog_hash`/`phases_hash` (SHA-256 hex opcional), `is_active`.
- Leitura pública apenas de versões ativas; escrita administrativa.

### `game_runs`
- `id uuid`, `user_id`, `phase_id`, `game_version_id` FK, `mode`, `status`.
- Status: `started`, `submitted`, `verified`, `rejected`, `expired`.
- `idempotency_key` única por usuário; `submit_key` única por usuário quando preenchida.
- `payload`/`result jsonb` validados como objetos limitados.
- `started_at`, `expires_at` (janela de 2 h), `submitted_at`, `verified_at` do servidor.
- Escrita exclusiva do servidor; o dono só lê as próprias partidas.

### `leaderboard_entries`
- PK `(season_id, user_id, phase_id)`.
- `best_stars`, `best_profit`, `score`, `run_id`, `achieved_at`.
- Sem grant e sem policy para o cliente. A leitura pública é só a view `leaderboard`.

### `saved_designs`
- `id uuid`, `user_id`, `name`, `phase_id`, `bench jsonb` validado, `is_public`,
  `share_slug` gerado e único.
- CRUD apenas do dono.

### `achievements` / `player_achievements`
- `achievements`: catálogo público (`id`, título, descrição, critério JSONB, pontos).
- `player_achievements`: PK `(user_id, achievement_id)`, leitura do dono, escrita do servidor.

### `seasons` / `daily_challenges`
- `seasons`: temporada com janela `starts_at`/`ends_at` (a migration cria a `s1` aberta).
- `daily_challenges`: um desafio por dia, fase e modificador JSONB; leitura pública ativa.

### `classes` / `class_members`
- `classes`: dono (professor), nome, `join_code` único gerado, arquivamento.
- `class_members`: papel `teacher`/`student`; o dono entra automaticamente como professor.
- Professor administra; aluno vê a própria turma/matrícula. Entrada por `join_code`
  depende de RPC/Edge Function futura com service role, para não permitir autoentrada
  arbitrária.

### `reports`
- Autor, alvo (`profile`, `design`, `run`, `leaderboard`), motivo, detalhes e status.
- Autor lê/cria apenas as próprias denúncias; triagem é server-side.

## RLS e políticas

Todas as tabelas acima têm `enable row level security`. Resumo:

- `profiles`: select/update do próprio `id`; update limitado por grant de coluna a
  `display_name`, `avatar_key` e `locale`.
- `career_progress`, `phase_progress`, `mode_progress`, `player_achievements`,
  `game_runs`: select do próprio `user_id`.
- `bench_saves`, `saved_designs`: CRUD do próprio `user_id`.
- `game_versions`, `seasons`, `achievements`, `daily_challenges`: select público
  (versões/conquistas/desafios apenas ativos).
- `classes`: select do dono ou membro; insert/update/delete do dono.
- `class_members`: select do próprio usuário ou dono da turma; insert/update/delete
  controlados por `is_class_owner`.
- `reports`: select/insert do próprio autor.
- `leaderboard_entries`: RLS habilitado, **sem policy e sem grant** para cliente.

As funções `is_class_owner` e `is_class_member` são `security definer` com
`search_path = ''` para evitar recursão de RLS entre `classes` e `class_members`.

## Ranking público

A view `public.leaderboard` expõe somente:

`season_id`, `season_name`, `phase_id`, `handle`, `display_name`, `avatar_key`,
`best_stars`, `best_profit`, `score`, `position`, `achieved_at`.

Ela não seleciona `auth.users`, não expõe e-mail, não expõe `user_id` e não lê campos
privados. A posição é calculada por `rank()` dentro de cada temporada/fase, ordenando por
`score`, `best_stars` e data. `anon` e `authenticated` recebem apenas `select` na view.

## Contrato das Edge Functions

### `POST /functions/v1/start-run`

Headers: `Authorization: Bearer <jwt do usuário>`.

Corpo permitido (campos extras são rejeitados):

```json
{
  "phase_id": "f1-forum",
  "game_version": "v0.6.0",
  "mode": "campaign",
  "idempotency_key": "cliente-8a2f-...-uuid"
}
```

Validações:
- `auth.getUser()` no servidor; sem confiar em `user_id` do corpo.
- `phase_id`, `game_version`, `mode` e `idempotency_key` por formato/allow-list.
- Versão existente e ativa em `game_versions`.
- Idempotência por `(user_id, idempotency_key)`: repetição devolve a mesma partida;
  mesma chave com fase/versão/modo diferentes retorna `409`.
- Timestamps e `start_nonce` gerados no servidor.

Resposta `201` (ou `200` idempotente): `run_id`, `start_nonce`, `phase_id`,
`game_version`, `engine_version`, `mode`, `status`, `started_at`, `expires_at`.

### `POST /functions/v1/submit-run`

Corpo permitido (campos extras, inclusive `xp`, `money`, `stars`, `score`, `result` e
`ranking`, são rejeitados):

```json
{
  "run_id": "uuid",
  "game_version": "v0.6.0",
  "idempotency_key": "submissao-8a2f-...-uuid",
  "difficulty": "normal",
  "bench": { "devices": [], "cables": [] },
  "metrics": { "mistakes": 0, "duration_ms": 120000 }
}
```

Validações:
- Autenticação via `auth.getUser()`.
- Payload máximo de 256 KiB e schema estrito da bancada.
- Propriedade: a query já filtra `user_id = auth.uid()` e há checagem explícita.
- Versão igual à reservada no `start-run`.
- Expiração no relógio do servidor.
- Idempotência: partida já `submitted`, `verified` ou `rejected` devolve o estado
  existente; submissão concorrente não duplica.
- **Sem** escrita de progressão/ranking enquanto a verificação não existir.

Resposta atual `202`:

```json
{
  "run_id": "uuid",
  "status": "submitted",
  "verified": false,
  "reason": "engine_bundle_not_embedded",
  "note": "Submissão registrada. A verificação e a progressão oficial dependem do bundle do motor."
}
```

## O que falta para a verificação oficial

1. Embarcar o bundle do motor oficial (catálogo + fases + `graph.js`) no ambiente das
   Edge Functions, com hash de catálogo/fases compatível com `game_versions`.
2. Recalcular no servidor: conexões válidas, equipamentos ativos, caminho até a internet,
   verba, erros e estrelas. Nunca confiar em `stars`/`xp`/`money` enviados pelo cliente.
3. Só depois atualizar `career_progress`, `phase_progress`, `mode_progress`,
   `player_achievements` e `leaderboard_entries`, com transação e idempotência por
   `run_id`.
4. Criar job/rotina para partidas `submitted` antigas e para expiração em lote.
5. Definir fórmula oficial de `score` (sugestão: `best_stars * 1_000_000 + max(best_profit, 0)`)
   e versionar mudanças de ranking.

## O que falta para OTP público e SMTP

Nada disso está configurado neste repositório:

- Projeto Supabase hospedado e domínio de Auth.
- Provedor SMTP próprio (Resend, SendGrid, Postmark, Amazon SES etc.) com remetente
  verificado, SPF/DKIM/DMARC e limites de envio.
- Templates de e-mail de confirmação, magic link/OTP e recuperação de senha.
- Configuração de OTP por e-mail no painel de Auth, expiração e tentativas.
- Rate limit, CAPTCHA (Turnstile/hCaptcha) e proteção contra abuso de envio.
- URLs de redirect permitidas (localhost e domínio oficial).
- Para OTP por SMS: provedor de SMS (Twilio/MessageBird etc.), custo por mensagem e
  conformidade LGPD.
- Job de limpeza de usuários não confirmados e política de retenção.
- Teste de ponta a ponta com caixa de entrada real; em Supabase local, o Inbucket serve
  apenas para desenvolvimento.

## Como aplicar localmente (quando o dono decidir)

```bash
# na raiz do repositório
npx supabase init          # cria supabase/config.toml (não criado neste lote)
npx supabase start
npx supabase db reset      # aplica 0001 e 0002
npx supabase functions serve start-run --env-file .env.local
npx supabase functions serve submit-run --env-file .env.local
```

`.env.local` deve conter apenas nomes/valores do ambiente local, nunca versionado:

```
SUPABASE_URL=...
SUPABASE_ANON_KEY=...
SUPABASE_SERVICE_ROLE_KEY=...
```

## Testes

```bash
npm test
```

O teste `tests/supabase.test.mjs` é estático: verifica existência dos arquivos, tabelas
centrais, RLS, policies de isolamento, ausência de e-mail na view de ranking, validações
das functions e ausência de segredos hardcoded. Ele não substitui `supabase db reset`
nem um teste de integração real.

## Verificação oficial embarcada (bundle do motor)

> Esta seção complementa (e, quanto à verificação, substitui) o bloco
> “O que falta para a verificação oficial” acima. O motivo legado
> `engine_bundle_not_embedded` não é mais retornado para submissões novas.

### Bundle gerado

`tools/homologacao/build-edge-engine.mjs` copia os módulos puros do jogo para
`supabase/functions/_shared/`, preservando os imports relativos:

- `data/ports.js`, `data/taxonomy.js`, `data/roles.js`
- `data/intro.js`, `data/operator.js`, `data/sports.js`, `data/campaign2.js`,
  `data/campaign3.js`, `data/briefings.js`
- `data/solutions.js` (`REFERENCES`)
- `data/equipment.js` (`CATALOG`)
- `engine/graph.js` (`evaluate`, `bill`, `stars`, `findProblem`, `canConnect`)

O script grava também:

- `index.js`: ponto único de entrada do motor embarcado. A Edge Function importa
  `CATALOG`, `ALL_PHASES`, `REFERENCES`, `evaluate`, `bill`, `stars`, `findProblem` e
  `canConnect` daqui; não existe segunda cópia manual das regras.
- `verify.js`: `verifySubmission(run, bench, difficulty)`, compartilhado por Deno e Node.
- `manifest.json`: SHA-256 e tamanho de cada arquivo de origem em `src/`, mais os hashes
  agregados `catalog`, `phases`, `engine` e `bundle`.
- `README.md`: aviso de pasta gerada.

Comandos:

```bash
# (re)gera o bundle depois de mexer em src/data ou src/engine
node tools/homologacao/build-edge-engine.mjs

# só valida: falha se o bundle estiver velho/divergente (usado no teste)
node tools/homologacao/build-edge-engine.mjs --check
```

O bundle é versionado junto com o repositório e conferido por
`tests/edge-engine.test.mjs` em Node, sem Deno, sem rede e sem projeto Supabase.

### `verifySubmission(run, bench, difficulty)`

1. Encontra a fase oficial pelo `phase_id` em `ALL_PHASES` e aplica a dificuldade
   (`facil`, `normal`, `profissional`) com `applyDifficulty` do motor.
2. Valida a bancada:
   - UIDs únicos e `type` existente em `CATALOG`;
   - portas existentes no equipamento, saída → entrada;
   - mesmo tipo nas duas pontas e no campo `type` do cabo;
   - uma ligação por porta;
   - veredito do próprio `canConnect` do jogo (sem reimplementar a regra).
3. Roda `evaluate` e `findProblem` no estado real.
4. Recalcula custo (`bill`), custo de referência (`REFERENCES[fase]`) e estrelas (`stars`).
   `stars`, `xp`, `money` e `cost` enviados pelo cliente são ignorados. `metrics.mistakes`
   é auto-relatado e só pode reduzir as estrelas.
5. Devolve `{ verified, reason, result }`; `verified` só é `true` quando `allOk` e
   `findProblem` é `null`.

### Resposta do `submit-run`

A Edge Function continua exigindo Bearer token, validando propriedade da partida,
versão reservada, expiração, formato da bancada, tamanho do payload e idempotência.

Em uma bancada válida, grava em `game_runs`:

- `status = 'verified'`
- `result` (estrelas, custo, lucro, requisitos, problema e hash/versão do bundle)
- `submitted_at` e `verified_at`
- `submit_key` e `payload`

Em uma bancada inválida, grava `status = 'rejected'` com o `reason` e o `result`
detalhado. Submissões antigas com `status = 'submitted'` continuam idempotentes e
respondem `legacy_submission_not_verified`.

Com a migration `0004_rewards.sql`, a Edge Function chama a RPC
`apply_verified_run(run_id)` depois de gravar `status = 'verified'`. A RPC, executada
com `service_role`, aplica em uma transação:

- XP (`(stars - best_stars) * 100`, nunca negativo);
- dinheiro (`profit - best_profit`, somente quando `on_air`);
- cartas (1 na primeira vez com 3 estrelas, máximo 3);
- `phase_progress` (melhores estrelas/lucro e número de partidas);
- `leaderboard_entries` (`score = best_stars * 1.000.000 + best_profit`).

A função é idempotente por `run_id`: a segunda chamada devolve
`applied: false, reason: already_applied` e não soma recompensa de novo. A resposta
do `submit-run` traz `rewards_pending` e `rewards`; se a RPC falhar, a partida
continua verificada e a rotina pode ser repetida sem duplicar.

### Limitações que continuam dependendo de Supabase/Deno

- Rodar a Edge Function de verdade (`supabase functions serve` / deploy) e validar
  Auth, RLS, `service_role` e escrita em `game_runs`.
- Testar a chamada HTTP de ponta a ponta com um projeto local/hospedado.
- Rodar o fluxo de recompensas com dois usuários e um projeto hospedado; a RPC foi
  aplicada e testada no Supabase local (`supabase/tests/rewards.sql`).
- Alinhar `game_versions.catalog_hash`/`phases_hash` com os hashes do manifest, se o
  projeto hospedado passar a exigir essa checagem de versão do conteúdo.
- Partidas antigas `submitted` exigem um job de reprocessamento para serem verificadas.

