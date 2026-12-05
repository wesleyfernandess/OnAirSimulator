# Supabase local — OnAirSimulator

Fundação local do backend: migrations versionadas, RLS e esqueletos das Edge Functions de
partida. **Não há projeto hospedado, credenciais, segredos ou cobrança neste diretório.**

O jogo publicado continua estático. Este backend é opcional e será ligado quando ranking,
turmas e sincronização online forem aprovados.

## Arquivos

```
supabase/
  migrations/
    0001_initial.sql      tabelas, FKs, constraints, índices, JSONB validado, triggers
    0002_rls.sql          RLS, policies, grants mínimos e view pública de ranking
  functions/
    start-run/index.ts    cria partida server-side, valida auth/versão/idempotência
    submit-run/index.ts   valida auth/propriedade/payload/versão e registra submissão
  README.md
docs/online/schema.md     desenho completo, contratos e limitações
tests/supabase.test.mjs   verificação estática
```

## Rodar localmente

Pré-requisitos: Docker + Supabase CLI.

```bash
npx supabase init        # gera supabase/config.toml (não incluído neste lote)
npx supabase start
npx supabase db reset    # aplica as migrations em ordem
```

As functions rodam com:

```bash
npx supabase functions serve start-run --env-file .env.local
npx supabase functions serve submit-run --env-file .env.local
```

`.env.local` (nunca versionado) define apenas:

```
SUPABASE_URL=...
SUPABASE_ANON_KEY=...
SUPABASE_SERVICE_ROLE_KEY=...
```

Não há valores reais no repositório. Para um projeto hospedado, os mesmos nomes são
configurados em **Edge Functions → Secrets** e no ambiente do front-end apenas a URL e a
chave pública/anon.

## Segurança

- RLS habilitado em todas as tabelas expostas.
- Dono lê apenas os próprios dados; bancadas/designs podem ser editados pelo dono.
- XP, dinheiro, resultado, conquistas e ranking são escritos **somente** pela service role.
- `leaderboard_entries` não tem grant para cliente; a leitura pública passa pela view
  `public.leaderboard`, que não usa `auth.users` nem expõe e-mail.
- `handle_new_user` e helpers internos não são executáveis por `anon`/`authenticated`.
- Edge Functions validam o JWT com `auth.getUser()` e nunca confiam em `user_id` do corpo.

## Limitações atuais

1. **Motor não embarcado.** `submit-run` aceita a submissão (`202`, `status: submitted`),
   mas não calcula estrelas/XP/dinheiro e não grava ranking. A resposta traz
   `verified: false` e `reason: "engine_bundle_not_embedded"`.
2. **Sem integração real.** As migrations não foram aplicadas num Supabase local nesta
   tarefa; o teste é estático (`tests/supabase.test.mjs`).
3. **Sem OTP/SMTP públicos.** Projeto hospedado, provedor SMTP, templates, rate limit,
   CAPTCHA, domínio e testes de entrega ainda precisam ser configurados.
4. **Turmas.** O professor administra a turma; entrada de aluno por `join_code` exige
   RPC/Edge Function futura com service role. Não há autoentrada insegura.
5. **`supabase/config.toml`** não foi criado porque este lote só pode tocar nos arquivos
   listados. Rode `npx supabase init` antes de `supabase start`.

## Teste

```bash
npm test
```

O teste estático cobre: arquivos, tabelas centrais, RLS, policies de isolamento, ranking
sem e-mail, validações de auth/payload/versão/idempotência e ausência de segredos.

## Referência

Ver `docs/online/schema.md` para o desenho das tabelas, matriz de acesso, contratos das
functions e checklist de OTP/SMTP.
