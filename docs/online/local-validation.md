# Validação local do Supabase — evidências

Data: 2026-12-05  
Ambiente: Supabase CLI 3.5.0 + Docker Desktop + Postgres 17 local.  
Nenhum projeto hospedado, SMTP público ou credencial de produção foi usado.

## 1. Subida e migrations

Comando:

```powershell
npx supabase start
```

Resultado:

- banco local em `127.0.0.1:54322`;
- API em `127.0.0.1:54321`;
- Studio em `127.0.0.1:54323`;
- Mailpit em `127.0.0.1:54324`;
- migrations aplicadas:
  - `0001_initial.sql`
  - `0002_rls.sql`
  - `0003_player_progress.sql`

## 2. RLS com dois usuários e anônimo

Arquivo: `supabase/tests/rls.sql`.

Comando:

```powershell
Get-Content supabase/tests/rls.sql -Raw | docker exec -i supabase_db_OnAirSimulator psql -U postgres -d postgres -v ON_ERROR_STOP=1
```

Resultado: `RLS_OK`.

O teste comprova:

- usuário A lê apenas a própria carreira e o próprio `player_progress`;
- usuário A não lê a carreira de B;
- usuário A não altera a carreira de B;
- usuário A não insere ranking oficial diretamente;
- anônimo não lê carreira.

## 3. OTP por código no ambiente local

- `POST /auth/v1/otp` para um e-mail de teste;
- código numérico de 6 dígitos entregue no Mailpit;
- `POST /auth/v1/verify` com `type: email`;
- sessão criada com `access_token`.

Resultado: `VERIFY_OK`, usuário de teste autenticado.

O template local `supabase/templates/magic_link.html` envia `{{ .Token }}` para o fluxo `verifyOtp` da UI.
Isso é válido apenas no ambiente local; produção exige SMTP, domínio e templates próprios.

## 4. `start-run` e `submit-run` reais

- `start-run` autenticado criou uma partida oficial (`status: started`) para `f1-forum`, versão `v1.0.0`.
- `submit-run` com a bancada de referência retornou:
  - `status: verified`;
  - `verified: true`;
  - `stars: 3`;
  - `cost: 3069`;
  - `engine_bundle.sha256` do bundle oficial.
- `submit-run` com bancada incompleta retornou:
  - `status: rejected`;
  - `verified: false`;
  - `reason: requirements_failed`;
  - `problem: inactive / Sem energia`.
- Payload com `stars`, `xp` e `money` enviados pelo cliente foi recusado com HTTP 400 (`unexpected_metric_fields`).

Isso comprova que o servidor:

- usa o mesmo motor do jogo, via bundle gerado;
- recalcula requisitos, custo e estrelas;
- não confia em XP/dinheiro/estrelas do cliente;
- grava o resultado da partida como verificado/rejeitado.

## 5. Limitações ainda reais

- Recompensas: a migration `0004_rewards.sql` aplica XP, dinheiro, cartas, `phase_progress`, `career_progress` e leaderboard uma única vez por `run_id`; testada em `supabase/tests/rewards.sql` (`REWARDS_OK`).
- A Edge Function foi validada no runtime local do Supabase; deploy hospedado não foi feito.
- OTP público com SMTP externo, domínio verificado e limites de produção não foram testados.
- A validação de venue ainda permite equipamentos fixos extras; anti-cheat pode ser endurecido.
- Hashes de `game_versions` ainda não são comparados ao manifest no `submit-run`.

## 6. Reprodução

```powershell
npx supabase start
Get-Content supabase/tests/rls.sql -Raw | docker exec -i supabase_db_OnAirSimulator psql -U postgres -d postgres -v ON_ERROR_STOP=1
npx supabase functions serve --env-file .env.local
```

O arquivo `.env.local` é local, ignorado pelo Git e contém apenas as chaves demo do Supabase local.
Nunca copie essas chaves para produção nem para o repositório.
