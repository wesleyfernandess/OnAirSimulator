# Fundação online e segurança — contribuição Draft (sem infraestrutura hospedada)

> **Estado:** proposta de fundação, não lançamento. Este PR contém **documentação + um módulo puro + testes**;
> não cria projeto Supabase, não configura SMTP, não publica credenciais, não altera o jogo offline e não
> publica nada. Não houve push, merge, deploy nem alteração em branches de terceiros.
>
> **Base do PR:** `origin/main` @ `8523b0b`. **Material de referência lido (sem copiar para este PR):**
> `origin/eddy/homologacao-expansao` @ `cc6ffe5` (`supabase/`, `docs/online/*.md`).
> Os PRs #70 (validação de entradas), #74 (integridade de saves) e #77 (browser sources) já estão publicados
> como contribuições separadas; este texto **não repete nem reimplementa** o que eles entregam. O módulo aqui
> admite `validateImportedJson` do #70 por **injeção opcional**, sem importá-lo.

---

## 1. O que este PR entrega — e o que não entrega

| Entrega | Arquivo | Finalidade |
|---|---|---|
| Contrato offline-first e envelope oficial | `src/data/online-guard.js` | módulo puro: sem rede, DOM, `localStorage` ou importações |
| Testes do contrato | `tests/online-guard.test.mjs` | 35 casos, incluindo injeção do validador do #70 |
| QA de navegador | `tests/e2e/qa_online_guard.py` | import real no Chromium e carga do jogo sem config online |
| Fundação documentada | `docs/online/fundacao-online.md` | este arquivo |

**Fora de escopo, explicitamente:** `app.js`, `briefings.js`, `solutions.js`, `graph.js`, `index.html`,
`supabase/`, `tools/online/`, GitHub Actions, Pages, segredos, `.env*`, projeto hospedado, SMTP, OTP real,
migrations executadas, deploy e publicação de ranking. Nenhum desses arquivos foi tocado aqui.

O backend descrito abaixo **já existe como desenho e SQL versionado na branch de referência**. Aqui ele é
apenas lido, resumido e revisado; as migrations **não foram aplicadas** a nenhum banco nesta tarefa.

---

## 2. Arquitetura e fronteiras de confiança

```
[ navegador estático — modo visitante ]
  index.html + src/  →  jogo 100% offline (localStorage)
  src/data/online-guard.js  →  contrato puro (sem fetch/DOM)
        |  opcional, opt-in, injetado por PR futuro
        v
[ Auth / PostgREST / Edge Functions ]  ← HTTPS, JWT do jogador
        |
        v
[ Postgres + RLS + service role ]  ← autoridade de XP, dinheiro, estrelas e ranking
```

| Dado | Origem | Confiança | Quem decide o valor final |
|---|---|---|---|
| Bancada (`devices`, `cables`) | navegador | entrada não confiável, validável | servidor reconstrói com o motor oficial |
| `phaseId`, `gameVersionId`, `mode`, `difficulty`, `seasonId` | navegador | contexto, validado contra catálogo | servidor confirma existência/versão ativa |
| `clientSubmissionId` | navegador | **somente idempotência** | banco (chave única por usuário) |
| `stars`, `xp`, `money`, `level`, `cost`, `profit`, `score`, `ranking` | navegador | **nunca aceito** | servidor recalcula |
| `mistakes` | navegador | auto-relatado, não verificável | não pode aumentar estrelas no ranking |
| `user_id`, e-mail, token, `service_role` | navegador | **proibidos no envelope** | `auth.uid()` no servidor |

Invariantes do módulo:

- `resolveRuntimeMode(config)` devolve `offline` quando não há config; config incompleta ou de exemplo
  também cai para `offline` sem erro. Chaves com aparência administrativa (`service_role`, `sb_secret_*`,
  `sbp_*`, JWT) são recusadas.
- `createSubmissionEnvelope()` tem **escopo `local` por padrão**. Só vira `competitive` com pedido
  explícito, `mode: 'campaign'`, temporada, versão e chave de idempotência válidos.
- `validateAuthority()` reconstrói o envelope canônico e compara; qualquer campo de autoridade,
  timestamp ou identidade injetado é recusado (`UNTRUSTED_FIELD` / `ENVELOPE_TAMPERED`).
- `createRankingKey()` separa `season|phase|mode|difficulty|version`; treino
  (`sandbox`/`academy`/`sos`) **nunca** gera chave de ranking.
- `preserveLocalSave()` preserva chaves legadas de saves antigos (`xp`, `money`, `cards`, `phases`, `seen`,
  ...) sem exigir online e sem mutar o objeto original.
- Mensagens de erro em **pt / en / es**, no mesmo padrão dos módulos puros do projeto.

### Contrato mínimo do envelope oficial

```json
{
  "contract": "onair.online.guard/1",
  "schema": "submission/1",
  "scope": "competitive",
  "phaseId": "f1-forum",
  "gameVersionId": "v0.6.0",
  "seasonId": "s1",
  "mode": "campaign",
  "difficulty": "normal",
  "clientSubmissionId": "<uuid-v4-gerado-pelo-cliente>",
  "state": { "devices": [], "cables": [] },
  "rankingKey": "s1|f1-forum|campaign|normal|v0.6.0"
}
```

`rankingKey` é **derivado** e nunca deve ser aceito como autoridade; o servidor o recalcula.

---

## 3. Dependências e instalação local

### Necessárias para este PR

- Node.js 18+ (validado com Node 22.23.4) e npm — apenas para `npm test`.
- Python 3 + `playwright` com Chromium instalado — apenas para o QA de navegador.
- Nenhuma dependência de terceiros no `package.json`; o módulo é ES puro.

```bash
npm test                          # 197 testes (162 existentes + 35 deste PR)
python tests/e2e/qa_online_guard.py   # 21 verificações no navegador
```

### Opcional — somente se alguém decidir rodar a stack local

A branch de referência documenta Docker + Supabase CLI. **Nada disso foi executado nesta tarefa.**

```bash
# somente depois de aprovação e em ambiente descartável
npx supabase init          # gera supabase/config.toml local (não versionado neste PR)
npx supabase start
npx supabase db reset      # aplica 0001..0006 em ordem, do zero
npx supabase functions serve start-run
npx supabase functions serve submit-run
```

Regras de higiene: `.env*` e `*.local` precisam estar no `.gitignore` **antes** de criar qualquer arquivo
local; dumps, `supabase/.temp/` e `config.toml` preenchido não entram no repositório. O site publicado
continua estático; módulos ES não funcionam via `file://` — use `python -m http.server 8080`.

### Variáveis de ambiente — exemplos **sem valores reais**

| Variável | Onde vive | Exemplo (falso, seguro para documentar) | Pode ir ao navegador? |
|---|---|---|---|
| `SUPABASE_URL` | frontend/Edge Functions | `https://<PROJECT_REF>.supabase.co` | **Sim** (endpoint) |
| `SUPABASE_ANON_KEY` / publishable | frontend/Edge Functions | `sb_publishable_<EXEMPLO>` | **Sim**, por design; poder vem da RLS |
| `SUPABASE_SERVICE_ROLE_KEY` | **somente** secrets das Edge Functions | `sb_secret_<EXEMPLO>` | **Nunca** |
| `PROJECT_REF` | operador/CLI | `<PROJECT_REF>` | Não necessário no jogo |
| `SMTP_HOST` / `SMTP_PORT` / `SMTP_USER` / `SMTP_PASSWORD` / `SMTP_FROM` | painel/secret manager | `smtp.<exemplo>.invalid` / `<remetente>` | **Nunca** |
| `JWT_SECRET`, connection string, PAT da CLI | cofre do operador | `<segredo>` | **Nunca** |

Nenhum valor acima é real. O guard rejeita chaves com formato administrativo no config do navegador.
Se houver suspeita de vazamento: rotacionar a chave, atualizar secrets, invalidar sessões e auditar logs.

---

## 4. Migrações 0001–0006 — revisão por leitura

> **Evidência:** as seis migrations foram **lidas** na branch de referência e comparadas entre si.
> **Não foram executadas** em Postgres local nem hospedado. Não há Docker/CLI rodando nesta tarefa,
> logo não há evidência de que a ordem aplica sem erro, de que policies funcionam com JWT real ou de que
> os testes SQL passam. O que segue é revisão de desenho, não resultado de execução.

| Migration | Conteúdo principal | Revisão / ponto de atenção |
|---|---|---|
| `0001_initial.sql` | `profiles`, `career_progress`, `phase_progress`, `game_versions`, `seasons`, `bench_saves`, `mode_progress`, `saved_designs`, `game_runs`, `leaderboard_entries`, `achievements`, `player_achievements`, `daily_challenges`, `classes`, `class_members`, `reports`; FKs, checks, índices, triggers `updated_at`; funções `is_valid_bench`, `is_valid_state`, `handle_new_user`, `add_class_owner_membership`; `revoke` das funções internas. | Limites explícitos: bancada até 200 devices / 600 cables e 256 KiB; `game_runs.payload` até 512 KiB e `result` até 64 KiB. `level` é coluna gerada por XP (`xp/250+1`), não gravável. Nenhum e-mail em `profiles`. Trigger em `auth.users` cria perfil/carreira no primeiro login. |
| `0002_rls.sql` | Habilita RLS nas 16 tabelas; policies de isolamento por `auth.uid()`; grants mínimos; helpers `is_class_owner` / `is_class_member` como `security definer` com `set search_path=''`; view `public.leaderboard`; grants explícitos. | `leaderboard_entries` não tem grant para cliente; só a view é pública. A view usa **`security_invoker = false`** (RLS do definer) e expõe colunas sanitizadas — decisão explícita pendente (D2). `seasons_select_public` usa `using (true)` para leitura de catálogo; aceitável, mas precisa ser confirmado no QA. |
| `0003_player_progress.sql` | `player_progress(user_id, key, payload, revision)` com RLS CRUD do próprio usuário e índice por `updated_at`. | É um documento chave/valor com revisão otimista, **não** fonte oficial de carreira. Um cliente autenticado pode escrever ali; nada pode promover esse conteúdo a XP/ranking sem validação do servidor. Limite de 256 KiB por payload. |
| `0004_rewards.sql` | `apply_verified_run(run_id, season)`; campos `rewards_applied_at` / `rewards`; fórmulas de XP, dinheiro, carta e score; `security definer`, `revoke ... from public, anon, authenticated`, `grant ... to service_role`. | Idempotente por `rewards_applied_at`, com lock em `game_runs` e `phase_progress`. Usava `search_path = public` — **substituído pela 0005**; não usar a 0004 isolada. |
| `0005_rewards_serialization.sql` | Substitui a função mantendo nome, assinatura e resposta; acrescenta `select ... for update` em `career_progress`, ordem de lock `game_runs → career_progress → phase_progress`, `search_path = ''` com objetos qualificados. | Corrige corrida entre duas partidas do mesmo jogador em fases diferentes. Não concede permissão nova. Continua exigindo `service_role`. |
| `0006_competitive_integrity.sql` | `game_runs.difficulty` (`facil`/`normal`/`profissional`); `game_versions.legacy` + constraint de hashes para versões novas; `leaderboard_entries` ganha `mode`, `difficulty`, `game_version_id` e nova PK composta; só `campaign` recebe recompensas; garante a linha de carreira antes do lock e usa `pg_advisory_xact_lock`. | Corrige A01–A04 da auditoria. **A view `public.leaderboard` não foi atualizada**: continua selecionando apenas `season_id, phase_id, ...` e calculando `rank() partition by season_id, phase_id`. Depois da 0006 existem várias linhas por jogador/fase (uma por modo/dificuldade/versão), então a view pode mostrar duplicatas e posições misturando categorias incomparáveis — ver decisão D1. `game_version_id` tem default `'legacy'` sem FK; `phase_progress` continua por `(user_id, phase_id)` (carreira não é por temporada). |

### Achados da revisão (para decisão, não corrigidos aqui)

- **F1 (bloqueante para ranking público):** view de ranking desatualizada em relação à PK da 0006.
  Recomendação: acrescentar `mode`, `difficulty`, `game_version_id` à projeção e ao `partition by` do
  `rank()`, ou criar uma view por categoria comparável.
- **F2:** `security_invoker = false` faz a view ler com permissões do dono. Isso é intencional para
  publicar rankings sem expor `leaderboard_entries`, mas precisar de aprovação explícita e teste A/B/anon.
- **F3:** `player_progress` é gravável pelo cliente; documento separado deve proibir sua promoção a
  resultado oficial.
- **F4:** migrações antigas com hashes nulos viram `legacy = true` e seguem aceitas. Definir política de
  expiração/rotulagem (D9) para não misturar épocas no ranking.

---

## 5. RLS — matriz revisada (ainda sem teste com JWT real)

| Tabela / visão | `anon` | Dono autenticado | Outro autenticado | Servidor |
|---|---|---|---|---|
| `profiles` | nada | select próprio; update só `display_name`, `avatar_key`, `locale` | nada | bypass |
| `career_progress`, `phase_progress`, `mode_progress`, `player_achievements`, `game_runs` | nada | **select** próprio | nada | escrita via RPC/Edge Function |
| `bench_saves`, `saved_designs` | nada | CRUD próprio | nada | bypass |
| `player_progress` (0003) | nada | CRUD próprio com revisão | nada | bypass |
| `game_versions`, `seasons`, `achievements`, `daily_challenges` | select (catálogo ativo) | select | select | escrita administrativa |
| `classes`, `class_members` | nada | dono/membro conforme policy | só o que a policy permitir | bypass |
| `reports` | nada | cria (`status='open'`) e lê os próprios | nada | triagem |
| `leaderboard_entries` | nada | nada | nada | escrita somente servidor |
| `public.leaderboard` (view) | select | select | select | — |

Funções internas (`set_updated_at`, `handle_new_user`, `add_class_owner_membership`, validações JSONB,
`is_class_owner`, `is_class_member`, `apply_verified_run`) usam `search_path = ''` e `revoke` explícito;
`apply_verified_run` só é executável por `service_role`.

**Não validado:** nenhuma política foi exercitada com `auth.uid()` real, dois usuários, anônimo, JWT
expirado ou CORS. A matriz acima é leitura de SQL, não evidência de isolamento.

---

## 6. OTP, Auth e e-mail — plano, não configuração

Desenho da branch de referência: login por e-mail com **código OTP ou link mágico**, opt-in, sem senha;
expiração curta, poucas tentativas, cooldown de reenvio, limite por e-mail/IP, captcha se houver abuso,
allowlist de URLs de retorno, respostas genéricas (não revelar se a conta existe), logs sem e-mail/token.

SMTP externo com domínio próprio verificado (SPF/DKIM/DMARC), remetente alinhado, quota e alerta; o SMTP
interno do provedor serve apenas para teste. Templates em pt, en e es sem dados sensíveis.

**Estado real:** nenhum projeto criado, nenhum e-mail enviado, nenhum domínio verificado, nenhum template
publicado, nenhum limite de taxa medido. A decisão de código vs link, cadastro aberto ou convidado, e a
política de apelido são do Wesley (D4).

---

## 7. Ranking e recompensas

- **Autoridade:** o cliente envia bancada, contexto e idempotência; o `submit-run` reconstrói a partida com
  o bundle oficial, valida `venue` e hashes de catálogo/fases, recalcula custo, verba, lucro e estrelas e só
  então chama `apply_verified_run`.
- **Fórmula (espelha `applyResult` do motor):** `xp = max(0, stars - best_stars)*100`;
  `money = max(0, profit - best_profit)` quando no ar; `cards = +1` na primeira vez com 3 estrelas (teto 3);
  `best_*` é `max`; `plays = +1` por partida verificada nova;
  `score = best_stars * 1_000_000 + max(best_profit, 0)`.
- **Idempotência:** `game_runs` tem chave única por `(user_id, idempotency_key)` e `submit_key` única;
  `apply_verified_run` usa `select ... for update` e `rewards_applied_at`. Reenvio não soma pontos.
- **Categorias:** `tecnico` usa `catalog-bill` (preços oficiais, calculados no servidor). A categoria
  `empresarial` (`finance-closing`) não tem RPC pública e falha fechada — não inventar dados.
- **Chave competitiva:** `season|phase|mode|difficulty|version` (módulo `online-guard.js`). Treino não
  compete. Isso evita que uma vitória em dificuldade fácil ou em versão antiga encabece a mesma tabela.
- **Privacidade:** a view pública expõe `handle`, `display_name`, `avatar_key` e métricas do jogo; sem
  e-mail, `user_id`, token ou metadados de sessão.
- **Limitação aberta:** `mistakes` é auto-relatado; sem log reproduzível de operações, a 3ª estrela não é
  auditável. Até decisão contrária, o ranking deve pontuar apenas o verificável (D3).

---

## 8. Organizações / turmas

O modelo da branch de referência usa `classes` + `class_members` (professor = dono, `join_code` único,
arquivamento). O dono entra como professor por trigger; RLS permite que o professor administre e que o
aluno veja apenas a própria turma/matrícula. **Entrada por `join_code` depende de RPC/Edge Function futura**
com `service_role` — não existe autoentrada insegura.

Não há, hoje, modelo de organização multi-institucional (escola/paróquia/empresa), papéis além de
`teacher`/`student`, convites, orçamento por turma ou relatório do professor. Antes de qualquer turma real,
precisam ser decididos: quem pode criar turma, fluxo de entrada, quem vê resultados de quem, retenção de
dados de menores e base legal (D6). Nada disso foi implementado neste PR.

---

## 9. Decisões que o Wesley precisa aprovar

| # | Decisão | Recomendação | Impacto se não decidida |
|---|---|---|---|
| D1 | Atualizar a view `public.leaderboard` para `mode`/`difficulty`/`game_version_id` e particionar `rank()` por eles | Aprovar antes de qualquer ranking público | Duplicatas e comparação inválida entre categorias (F1) |
| D2 | Manter `security_invoker = false` na view ou trocar por `invoker` + policy pública | Manter por enquanto, com teste A/B/anon explícito | RLS da view fica sem evidência; risco de aceitar ou rejeitar leitura indevida |
| D3 | Como tratar `mistakes` / 3ª estrela no ranking | Não pontuar estrelas não auditáveis até existir log de operações | Ranking pode ser influenciado por valor declarado pelo cliente |
| D4 | Código OTP vs link mágico; cadastro aberto ou convidado; apelido obrigatório | Escolher um fluxo, fechar cadastro se houver abuso | Config de Auth e SMTP não pode ser finalizada |
| D5 | Temporada: carreira acumula entre temporadas? ranking por versão? | Carreira acumulada; ranking separado por versão (já implementado na chave) | Jogadores podem esperar reset que não existe; ou comparação entre patches |
| D6 | Modelo de turmas/organizações, entrada por `join_code`, papéis e dados de menores | Começar com `classes` atual, sem autoentrada; RPC separada | Risco de privacidade e escopo de professores ambíguo |
| D7 | Aviso de privacidade, controlador/contato, exportação/exclusão, retenção e backups | Definir antes de abrir login | Não há base documentada para LGPD; não declarar conformidade |
| D8 | Fonte de deploy do site e CI (não alterada aqui) | Manter Pages estático até decisão separada | Nenhuma publicação automática; este PR não mexe em deploy |
| D9 | Versões `legacy` sem hashes: aceitar por quanto tempo? | Marcar legadas e exigir hash em toda versão nova | Rankings de épocas diferentes podem ser comparados sem lastro |
| D10 | Criar projeto Supabase e coletores de custo/OTP | Somente após D1–D7 e com conta sob responsabilidade do projeto | Sem projeto, nada do Online sai do papel |

---

## 10. O que foi e o que **não** foi validado

### Validado neste PR (evidência real)

- `npm test`: **197/197** testes passam (162 preexistentes + 35 de `online-guard.test.mjs`).
- `python tests/e2e/qa_online_guard.py`: **21/21** verificações no Chromium, servidor local `127.0.0.1`,
  sem config online: módulo importa, jogo carrega como visitante, nenhuma requisição Supabase, nenhum
  global online exigido, nenhum erro de página.
- Leitura comparativa das migrations 0001–0006 e dos documentos de segurança/recompensas da branch de
  referência; achados F1–F4 registrados acima.
- Ausência de segredos nos arquivos deste PR (somente placeholders entre `<...>`).

### Não validado — não afirmar o contrário

- **Migrations não executadas:** nenhum Postgres local, Docker ou Supabase CLI foi iniciado. Não há
  evidência de que `0001..0006` aplicam em ordem, de que constraints funcionam ou de que os testes SQL da
  branch de referência passam.
- **RLS não testada com sessão real:** nenhum `auth.uid()`, usuário A/B, anônimo, JWT expirado ou CORS.
- **OTP/SMTP não testados:** nenhum e-mail enviado, domínio verificado, quota, captcha ou taxa medida.
- **Edge Functions não executadas:** `start-run`/`submit-run` em Deno, bundle do motor no servidor,
  guards de `venue`/hash e idempotência HTTP não foram exercitados aqui.
- **Ranking sem dados reais:** nenhum projeto hospedado, nenhuma submissão gravada, nenhum sincronismo
  entre dois navegadores, nenhuma disputa de concorrência entre sessões.
- **Segurança de produção não provada:** CSP/cabeçalhos, XSS em apelidos, replay HTTP, payload excessivo,
  exportação/exclusão e resposta a incidente seguem como requisitos, não como garantias.
- **Integração com o jogo não feita:** o módulo existe isoladamente; nenhum botão, serviço ou tela foi
  ligado a ele. Isso exige PR separado e aprovação das decisões acima.

> Regra de ouro: código lido e teste local provam o contrato do módulo; **não** provam que o online está
> pronto. Enquanto D1–D10 não estiverem fechados e o QA hospedado não existir, o site continua apresentado
> como modo visitante.

---

## 11. Referências

- `docs/online/security.md`, `docs/online/schema.md`, `docs/online/rewards.md`,
  `docs/online/local-setup.md`, `docs/online/external-supabase.md`, `docs/online/qa-plan.md`
  (branch `eddy/homologacao-expansao`).
- `supabase/migrations/0001_initial.sql` … `0006_competitive_integrity.sql` (mesma branch, somente leitura).
- Contratos já publicados: #70 `src/data/input-validation.js`, #74 `src/data/saves-integrity.js`,
  #77 `tests/e2e/qa_browser_sources.py` — não duplicados neste PR.
