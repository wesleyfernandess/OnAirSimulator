# Fechamento — Supabase local, Frente E

**Data:** 2026-12-08. **Executor:** subagente Frente E (segurança/Supabase local).
**Árvore de partida:** `2aaa121` (`integra`), que incorpora o material do PR #92
(`eddy/pr-online-foundation` @ `6e90978`). **Branch de entrega:**
`eddy/pr-supabase-closure`. **Nenhum push, merge, deploy ou alteração em branches
alheias.** Nenhum projeto hospedado, credencial de produção, SMTP pago ou serviço
externo foi criado.

> **Estado do Draft:** o PR #92 **continua Draft e NÃO homologado**. Este branch
> entrega evidência de execução local e a correção D1 proposta; ela **não**
> transforma a fundação online em pronta para publicação. A homologação depende
> das decisões D1–D10 e das novas D11/D12 registradas abaixo.

---

## 1. Disponibilidade real do ambiente (comandos e saídas)

| Recurso | Resultado observado | Evidência |
|---|---|---|
| Docker CLI | Disponível: `Docker version 29.9.2`, client `desktop-linux` | `docker version` |
| Docker daemon | **Inicialmente indisponível**: `failed to connect to the docker API at npipe:////./pipe/dockerDesktopLinuxEngine` | `docker info --format '{{.ServerVersion}}'`; `npx supabase status` devolveu `StatusDbInspectError` |
| Serviço Windows | `com.docker.service` = `Stopped`, `Manual`; `Start-Service` falhou com “Não é possível abrir o serviço” (sem elevação) | `Get-Service com.docker.service`; `Start-Service com.docker.service` |
| Docker Desktop | **Iniciado localmente** via `Start-Process 'C:\Program Files\Docker\Docker\Docker Desktop.exe'`; após ~35 s `docker info` respondeu `29.9.2` | PID de launch registrado no log local; `docker info` |
| Supabase CLI | Disponível via cache: `npx --no-install supabase --version` → `3.5.0` (o binário **não** está no PATH como `supabase`) | `npx --no-install supabase --version` |
| PostgreSQL local | `public.ecr.aws/supabase/postgres:17.12.0.006`, container `supabase_db_onaire2e`, porta **55322** (stack isolada) | `docker ps`; `npx supabase status -o json` |
| Capturador de e-mail | Mailpit `v1.31.3`, container `supabase_inbucket_onaire2e`, web/API em `127.0.0.1:55324` — **funcionou**: recebeu os OTPs de teste | `docker ps`; `GET /api/v1/messages` e `/api/v1/message/<id>` |
| Stack pré-existente | `supabase_*_OnAirSimulator` já estava rodando nas portas 54321–54324; **não foi alterada**. A stack deste trabalho usa `project_id = onaire2e` e portas 55320/55321/55322/55323/55324/55327 | `docker ps`; `supabase/config.jsonc` local (não versionado) |

O bloqueio inicial era **ambiental e real** (daemon parado), não uma suposição:
foi documentado com os comandos acima antes de qualquer execução de migration.
Depois de iniciar o Docker Desktop, a verificação local tornou-se possível.

---

## 2. Testes realmente executados

Todos os comandos abaixo rodaram dentro de
`C:/Users/eddyr/AppData/Local/Temp/opencode/closeup/e/`, sobre a stack isolada
`onaire2e`. Nenhum resultado foi inferido de documentação antiga.

### 2.1 Suíte JavaScript e QA de navegador

| Comando | Resultado |
|---|---|
| `npm test` (na árvore `2aaa121`, antes e depois da entrega) | **580/580** testes passam, 0 falhas |
| `python tests/e2e/qa_online_guard.py` | **21/21 verificações OK** (Chromium local, sem config online; nenhuma requisição Supabase) |

O QA cobre: import do módulo, modo offline sem config, recusa de chave administrativa,
envelope local vs. competitivo, campo de autoridade rejeitado (`UNTRUSTED_FIELD`),
envelope alterado (`ENVELOPE_TAMPERED`), treino fora do ranking
(`NON_COMPETITIVE_MODE`), chaves separadas por dificuldade, save antigo preservado,
mensagens pt/en/es e jogo carregando como visitante.

### 2.2 Migrations do zero e de versões anteriores

| Cenário | Comando | Resultado |
|---|---|---|
| Do zero, 0001→0007 | `npx supabase db reset` | `0001,0002,0003,0004,0005,0006,0007`; view com 14 colunas |
| De 0001→0003, depois upgrade | mover 0004–0007 para fora, `db reset`, inserir `game_versions` legado `v0.5.0` com hashes nulos, restaurar arquivos, `npx supabase migration up` | aplicou `0004,0005,0006,0007`; `v0.5.0` ficou `legacy = true`; versões `0001…0007`; view com 14 colunas |

A migração nova entregue é
`supabase/migrations/0007_leaderboard_view_alignment.sql`. Ela **não reescreve**
0001–0006: corrige a projeção da view pública e usa `CREATE OR REPLACE VIEW`
(colunas novas acrescentadas no fim, como exige o Postgres).

### 2.3 D1 — incompatibilidade da view `leaderboard` (reproduzida e corrigida)

Antes da correção, com duas linhas legítimas da mesma fase em categorias
incomparáveis:

```
ERROR:  column "mode" does not exist        -- a view não expunha modo/dificuldade/versão
 phase_id | handle                  | score   | position
 f1-forum | player_92993921c0fa4369 | 3002000 | 1
 f1-forum | player_73563cf534c04109 | 2001000 | 2
```

Ou seja: fácil e profissional disputavam a **mesma** posição. Depois de aplicar a
0007:

```
 phase_id | mode     | difficulty   | game_version_id | handle                  | score   | position
 f1-forum | campaign | facil        | v0.6.0          | player_92993921c0fa4369 | 3002000 | 1
 f1-forum | campaign | profissional | v0.6.0          | player_73563cf534c04109 | 2001000 | 1
```

Uma linha `sandbox` com `score = 99999999` foi inserida de propósito e **não**
apareceu na view (`count = 0`), confirmando o filtro `mode = 'campaign'`. Leitura
`anon` pela API (`GET /rest/v1/leaderboard`) respondeu 200 com 2 linhas; a view
mantém `security_invoker = false`, sem e-mail/`user_id`/token, e os grants
`select` para `anon`/`authenticated` foram reaplicados.

**Decisão D1:** a correção está implementada e executada localmente, mas depende
da aprovação do Wesley antes de entrar em qualquer release. O PR #92 continua
Draft.

### 2.4 OTP local e RLS com dois usuários + anônimo

- `POST /auth/v1/otp` para dois e-mails de teste; código de **6 dígitos** lido no
  Mailpit (`/api/v1/messages` → `/api/v1/message/<id>`); `POST /auth/v1/verify`
  com `type: 'email'` devolveu `access_token` para **A e B**. Nenhum SMTP externo.

| Verificação (PostgREST, token real de A) | Resultado |
|---|---|
| A lê a própria `career_progress` | HTTP 200, 1 linha |
| A filtra `career_progress` pelo `user_id` de B | HTTP 200, **0 linhas** |
| A tenta `PATCH` na carreira de B (`xp = 99999`) | HTTP **403** |
| A escreve no próprio `bench_saves` | HTTP **403** antes do grant; HTTP 201/200 depois do grant temporário — ver D11 |
| A lê `bench_saves` de B | HTTP 200, **0 linhas** |
| A escreve direto em `leaderboard_entries` | HTTP **403** |
| `anon` lê `career_progress` | HTTP **401** |
| `anon` lê a view `public.leaderboard` | HTTP **200**, linhas visíveis |

Testes SQL versionados da branch de referência (container alterado via
`ONAIR_TEST_DB_CONTAINER=supabase_db_onaire2e` quando aplicável):

| Arquivo | Resultado |
|---|---|
| `supabase/tests/rls.sql` | `RLS_OK`, exit 0 |
| `supabase/tests/security.sql` | `SECURITY_OK xp=600 money=3000 cards=3 plays=2 score=3001000` |
| `supabase/tests/rewards.sql` | `REWARDS_OK xp=300 money=1000 stars=3 plays=1` (após semear o `auth.users` da fixture) |
| `supabase/tests/security-0006.sql` | `SECURITY_0006_SQL_OK xp=300 money=2000 cards=2 ranking=2` |
| `node supabase/tests/security-0006-run.mjs` | `SETUP_OK|0|4`, PIDs distintos `436`/`437`, `already_applied` no run repetido, `non_competitive_mode` no sandbox, `CONCURRENCY_0006_OK xp=500 money=2500 cards=2 plays=2 ranking_f1=2`, `CONCURRENCY_0006_E2E_OK` |

### 2.5 Autoridade do servidor (Edge Functions locais)

`npx supabase functions serve --env-file _local/edge.env` (chaves **demo locais**,
arquivo temporário não versionado; o processo foi encerrado pelo timeout de 120 s
do shell após a coleta). Chamadas com JWT de usuário real:

| Chamada | Resposta observada |
|---|---|
| `start-run` com fase/versão/idempotência válidas | HTTP **201**, `status: started`, `run_id`, `start_nonce` |
| `submit-run` com bancada de referência de `f1-forum` | HTTP **200**, `verified: true`, `stars: 3`, `cost: 3069`, `profit: 931`; recompensas `xp: 300`, `money: 931`, `score: 3000931` |
| `submit-run` com `stars`/`xp`/`money` extras do cliente | HTTP **400**, `{"error":"unexpected_fields"}` — autoridade permanece no servidor |
| `submit-run` repetindo o mesmo `run_id`/idempotência | HTTP **200**, `idempotent: true`, mesmas recompensas (sem duplicação) |
| `submit-run` com bancada vazia num **novo** `run_id` | HTTP **200**, `status: rejected`, `verified: false`, `reason: requirements_failed`, `rewards: null`, `rewards_reason: rejected` |
| `submit-run` com bancada vazia no `run_id` já verificado | HTTP 200, `idempotent: true` — a idempotência prevalece sobre o payload alterado |

O bundle oficial foi conferido: `engine_bundle.sha256 =
fc64e3b0c7fd36fc270b5d1782682a61c4f3b537b2c320986282167f8e07f194`. A versão
`1.0.0` foi registrada com os hashes do `manifest.json`.

### 2.6 Sincronização/offline-first por modo

Aqui a evidência é **contratual**, não de UI conectada:

- `online-guard.js` é puro (sem rede, DOM, `localStorage` ou imports) e seus 35
  testes passam dentro da suíte de 580; o QA de navegador confirma o import real
  sem ligar serviços online.
- Campanha gera chave competitiva `s1|f1-forum|campaign|normal|v0.6.0`; sandbox,
  academia e SOS retornam `NON_COMPETITIVE_MODE` e não geram chave de ranking.
- `preserveLocalSave()` preserva saves legados sem exigir online (verificado no
  navegador). Bancadas por fase e carreira continuam em `localStorage` — o módulo
  não mexe neles.
- **Não foi feito:** sincronização real entre dois navegadores, bots de modo livre
  ou fluxo da produtora enviando estado para o Supabase. O #92 não liga o módulo a
  nenhum botão/serviço; isso segue como trabalho futuro e depende das decisões do
  Wesley. A RPC e o Edge Function provaram autoridade, não sincronismo de cliente.

---

## 3. Achados novos (não corrigidos neste branch)

| ID | Achado | Evidência real | Encaminhamento |
|---|---|---|---|
| D11 | `0001_initial.sql` revoga `EXECUTE` de `is_valid_bench(jsonb)` e `is_valid_state(jsonb)` para `PUBLIC`, `anon` e `authenticated`, mas essas funções são chamadas por **check constraints** em tabelas com CRUD do cliente (`bench_saves`, `saved_designs`, `mode_progress`). Insert legítimo de A falhava com `42501 permission denied for function is_valid_bench`. | Insert antes do grant: HTTP 403 com `{"code":"42501","message":"permission denied for function is_valid_bench"}`. Depois de `grant execute ... to authenticated`: HTTP 200/201. | Requer decisão do Wesley: conceder `EXECUTE` a `authenticated` para as duas funções puras, ou redesenhar as constraints. **Não incluído** na 0007 para não alterar grants sem aprovação. |
| D12 | `tools/online/register-game-version.mjs` gera `engine_version` com o SHA de 64 caracteres do bundle, violando `game_versions_engine_version_check` (`<= 40`). | Saída do tool + `ERROR: new row for relation "game_versions" violates check constraint "game_versions_engine_version_check"`. | Corrigir o tool para usar `bundle_version` (`1.0.0`); neste teste o registro foi feito com SQL manual e os hashes corretos do manifest. |

---

## 4. Revisão da consolidação #95 (sem duplicar #70/#74)

O PR #95 (`SEGURANCA-DADOS`, `eddy/pr-data-security` @ `52e28f6`) substitui #70 e
#74. Diferença revisada contra `origin/main`: `src/data/input-validation.js`,
`src/data/saves-integrity.js`, `tests/input-validation.test.mjs`,
`tests/saves-integrity.test.mjs` e os respectivos QAs.

| Tema | Coberto por #95? | Conclusão deste branch |
|---|---|---|
| Importação JSON / prototype pollution | **Sim**, parcialmente: `input-validation.js` e `saves-integrity.js` têm `DANGEROUS_KEYS = ['__proto__','constructor','prototype']`, usam `defineProperty` para não disparar setter e rejeitam `NaN`/`Infinity` | Não reimplementar. #92 admite `validateImportedJson` por injeção opcional, sem importar. |
| Saves | **Sim** para integridade (`saves-integrity.js`); **não** para o módulo `src/data/saves.js` (v1→v2→v3) | Não duplicar; a lacuna de migração de saves é de outra frente. |
| XSS / escape | `esc()` já existe na `main`; #95 não adiciona novo sink | Sem mudança aqui. `tests/security-local.test.mjs` e `src/data/scenario-schema.js` **não estão** em #95 — a frente de importação/editor permanece responsável por eles. |
| postMessage | #95 **não** contém `src/integrations/session-bus.js` | O session-bus existente valida `protocol`, `sessionId` e `origin` no `receive()` (`src/integrations/session-bus.js:157-166`); não foi alterado nem duplicado. |
| CSP | #95 **não** contém a meta CSP; ela existe no `index.html` desta árvore (`index.html:27`, hash `NcsVPgSXca7FWkoVAmcYt/VkOsE/Ysrh9t8oCcvjYt4=`) | Não reintroduzir. Lembrar que meta CSP não cobre `frame-ancestors`/HSTS e que o hash deve ser recalculado se o script inline mudar. |

---

## 5. Limitações e bloqueios que permanecem

1. **Nada foi homologado.** #92 segue Draft; a correção D1 está proposta, não
   aprovada pelo Wesley. Não houve push, merge, deploy nem mudança em `main`.
2. **Sem projeto hospedado, domínio, SMTP ou segredos reais.** OTP foi testado
   apenas no Mailpit local; entrega de e-mail, SPF/DKIM/DMARC, quota, captcha e
   limites de produção não foram medidos. Chaves demo locais ficaram em arquivo
   temporário ignorado e foram removidas do disco antes do commit.
3. **Edge Functions não foram deployadas.** Foram servidas localmente e o
   processo foi encerrado por timeout; não há deploy nem secret gerenciado.
4. **Sincronização entre clientes não implementada** no #92; ver §2.6.
5. **D11/D12 em aberto** — afetam saves graváveis pelo cliente e o registro de
   versões; não foram alterados sem decisão.
6. **Ambiente reprodutível:** o Docker Desktop estava parado no início e precisou
   ser iniciado manualmente. A stack isolada `onaire2e` usa portas 55321–55327
   para não interferir na stack `OnAirSimulator` pré-existente.

---

## 6. Como reproduzir

```powershell
# na worktree de eddy/pr-supabase-closure
npx --no-install supabase status -o json
npx --no-install supabase db reset                       # 0001..0007 do zero
$env:ONAIR_TEST_DB_CONTAINER='supabase_db_onaire2e'
node supabase/tests/security-0006-run.mjs
Get-Content supabase/tests/rls.sql -Raw | docker exec -i supabase_db_onaire2e psql -U postgres -d postgres -v ON_ERROR_STOP=1
Get-Content supabase/tests/security.sql -Raw | docker exec -i supabase_db_onaire2e psql -U postgres -d postgres -v ON_ERROR_STOP=1
Get-Content supabase/tests/rewards.sql -Raw | docker exec -i supabase_db_onaire2e psql -U postgres -d postgres -v ON_ERROR_STOP=1
npm test
python tests/e2e/qa_online_guard.py
```

Os arquivos de teste locais, o `config.jsonc` ajustado e o `.env` temporário são
artefatos somente do ambiente `closeup/e/` e **não** fazem parte deste branch.
