# Supabase externo no GitHub Pages — runbook

> **Status:** preparação de integração. Nenhum projeto Supabase foi criado, nenhuma
> migration foi aplicada em projeto hospedado e nenhuma credencial real está no
> repositório. Este documento é o caminho para o Wesley fazer isso com aprovação.
>
> **Regra que não muda:** o navegador só recebe a URL do projeto e a chave
> **pública** (`anon`/publishable). A `service_role`, a `sb_secret_*` e qualquer
> personal access token (`sbp_*`) ficam **somente** nos secrets das Edge Functions
> e nunca em `supabase-config.js`, no artifact do Pages ou no código do jogo.

## 1. O que já está pronto no repositório

| Peça | Papel |
|---|---|
| `supabase-config.js` | Versão versionada com `window.ONAIR_SUPABASE = null`; modo visitante por padrão |
| `supabase-config.example.js` | Exemplo comentado, sem credenciais |
| `src/config/supabase-boot.js` | Lê a configuração (global → meta tags → localStorage), valida e aplica em `src/config/supabase.js` |
| `src/ui/app.js` | Chama `applySupabaseBoot()` no topo, antes de criar o engine de sincronização |
| `tools/online/configure-supabase.mjs` | Gera `supabase-config.js` a partir de argumentos ou variáveis de ambiente; `--check` só valida |
| `tools/online/check-supabase.mjs` | Testa `auth/v1/health` e `rest/v1/` com a chave pública, sem enviar e-mail |
| `tests/supabase-boot.test.mjs` | Testes de boot, prioridade, rejeição de chave administrativa e `--check` |
| `.github/workflows/pages-supabase.yml` | Workflow **manual** que testa, gera a config e empacota o site; deploy só com aprovação |

O jogo continua 100% estático e jogável sem Supabase. A configuração pública é
aditiva: sem ela, `src/services/client.js` devolve `null` e nada chama a rede.

## 2. Decisões antes de criar o projeto

1. **Projeto separado para produção.** Não reuse um projeto de teste/QA para o
   site oficial; dados de jogador e ranking ficam no mesmo banco.
2. **Região.** Para o público brasileiro, use `South America (São Paulo)`
   (`sa-east-1`) se estiver disponível no plano. A região não pode ser trocada
   depois sem recriar o projeto.
3. **Plano e limites.** Confira no painel os limites vigentes de projetos,
   banco, e-mails e bandwidth. OTP público com SMTP próprio tem custo/limite do
   provedor de e-mail.
4. **Domínio.** O site oficial é `https://onairsimulator.com` (CNAME do
   repositório). O endereço temporário do Pages é
   `https://wesleyfernandess.github.io/OnAirSimulator/`.
5. **Quem aprova.** O deploy no Pages é manual e passa pelo environment
   `github-pages`, com o Wesley como revisor obrigatório.

## 3. Criar e preparar o projeto

### 3.1 Criar no painel

1. Entre em <https://supabase.com/dashboard> e crie um projeto novo.
2. Escolha a organização, um nome (ex.: `onairsimulator-prod`) e a região.
3. Gere uma senha forte para o banco e guarde-a no gerenciador de senhas. Ela
   **não** vai para o repositório nem para o navegador.
4. Anote em lugar seguro:
   - **Project ref** (Settings → General → Reference ID);
   - **Project URL** (Settings → API, formato `https://<ref>.supabase.co`);
   - **Publishable key** (Settings → API Keys; formato `sb_publishable_...`) ou,
     em projeto legado, a **anon key** JWT.

Não copie a `service_role`/secret key para nenhum arquivo do repositório.

### 3.2 Linkar o repositório e aplicar migrations

Pré-requisitos: Node 18+ (recomendado 22), Docker apenas para o ambiente local,
e Supabase CLI via `npx`.

```bash
cd OnAirSimulator
npx supabase --version
npx supabase login
```

O repositório mantém `supabase/config.jsonc` como referência, mas o CLI lê
`supabase/config.toml`. Se esse arquivo ainda não existir:

```bash
npx supabase init
```

Depois linke o projeto e aplique as migrations versionadas:

```bash
npx supabase link --project-ref <PROJECT_REF>
npx supabase db push
```

O `db push` aplica, em ordem, `0001_initial.sql`, `0002_rls.sql`,
`0003_player_progress.sql` e `0004_rewards.sql`. **Nunca** rode `db reset` contra
o projeto hospedado: ele apaga dados. Em caso de dúvida, use
`npx supabase migration list` antes de aplicar.

### 3.3 Publicar as Edge Functions

```bash
npx supabase functions deploy start-run --project-ref <PROJECT_REF>
npx supabase functions deploy submit-run --project-ref <PROJECT_REF>
```

As funções usam `auth.getUser()` e a service role no servidor. O CORS delas já
aceita o site; não é preciso cadastrar origem no GitHub Pages para as functions.

### 3.4 Configurar os secrets das functions

A service role fica **somente** no ambiente das Edge Functions:

```bash
npx supabase secrets set SUPABASE_SERVICE_ROLE_KEY=<service_role> --project-ref <PROJECT_REF>
npx supabase secrets set SUPABASE_URL=https://<ref>.supabase.co --project-ref <PROJECT_REF>
npx supabase secrets set SUPABASE_ANON_KEY=<chave_publica> --project-ref <PROJECT_REF>
```

O Supabase normalmente injeta `SUPABASE_URL` e `SUPABASE_ANON_KEY`; explicitar
ajuda a evitar divergência. Não coloque esses comandos em histórico compartilhado
nem em arquivo versionado. `.env.local` é local, está no `.gitignore` e não deve
ser commitado.

### 3.5 Auth: URLs, OTP, SMTP e templates

No painel do projeto:

1. **Authentication → URL Configuration**
   - **Site URL:** `https://onairsimulator.com`
   - **Additional Redirect URLs:**
     ```text
     https://onairsimulator.com/**
     https://www.onairsimulator.com/**
     https://wesleyfernandess.github.io/OnAirSimulator/**
     http://localhost:8080/**
     http://127.0.0.1:8080/**
     ```
   - Mantenha as URLs do Pages e de dev enquanto o domínio customizado estiver
     em transição. Remova as de dev quando não forem mais necessárias.

2. **Authentication → Providers → Email**: habilitado. O jogo usa
   `signInWithOtp` + `verifyOtp` (código numérico), não senha.

3. **Templates de e-mail**: o fluxo da UI espera um código. No template de
   Magic Link/OTP do painel, inclua `{{ .Token }}` (o arquivo de referência é
   `supabase/templates/magic_link.html`). Sem esse campo, o e-mail chega sem o
   código e o login não fecha. Ajuste assunto, remetente e texto para produção;
   não deixe a frase de "ambiente local" no e-mail oficial.

4. **SMTP próprio**: Authentication → Emails → SMTP Settings. Configure host,
   porta, usuário, senha e remetente de um provedor (Resend, SendGrid, SES etc.).
   Verifique o domínio (SPF/DKIM) antes de divulgar. O SMTP padrão do Supabase é
   limitado e não serve para OTP público.

5. **Rate limits e CAPTCHA**: revise Authentication → Rate Limits (e-mails por
   hora, tentativas de OTP) e considere Turnstile/hCaptcha antes de abrir o
   cadastro para o público. Isso reduz abuso de envio de e-mail.

### 3.6 CORS e domínio customizado

- As APIs REST/Auth do Supabase respondem com CORS para o navegador; **CORS não
  é autorização**. Quem protege os dados é a RLS. Não tente "liberar o domínio"
  no lugar de revisar policies.
- As Edge Functions do repositório devolvem `Access-Control-Allow-Origin: *`.
  Se quiser restringir depois, troque para `https://onairsimulator.com` e teste
  preflight `OPTIONS`.
- O CNAME `onairsimulator.com` é do GitHub Pages; a URL do Supabase continua
  `https://<ref>.supabase.co`. Não aponte DNS do domínio para o Supabase.
- Se o Pages estiver em subdiretório (`/OnAirSimulator/`), os caminhos relativos
  do jogo continuam funcionando; a URL do Supabase é absoluta na config.

## 4. Configurar o frontend

### 4.1 Opção recomendada: script local

```bash
node tools/online/configure-supabase.mjs \
  --url https://<ref>.supabase.co \
  --anon-key <chave_publica>
```

Ou, sem argumentos, com variáveis de ambiente:

```bash
SUPABASE_URL=https://<ref>.supabase.co \
SUPABASE_ANON_KEY=<chave_publica> \
node tools/online/configure-supabase.mjs
```

O script:
- valida URL `https` (aceita `http://localhost` e `http://127.0.0.1` para dev);
- recusa `service_role`, `sb_secret_*` e `sbp_*`;
- grava `supabase-config.js` com a chave pública;
- nunca imprime a chave.

Para só validar sem escrever:

```bash
node tools/online/configure-supabase.mjs --check
```

> **Não faça commit da versão preenchida.** O repositório deve manter
> `window.ONAIR_SUPABASE = null`; o workflow gera a versão preenchida apenas no
> runner. Para restaurar: `git checkout -- supabase-config.js` (ou apague o
> conteúdo e deixe `null`).

### 4.2 QA local sem alterar arquivo

No console do navegador, em um projeto de QA:

```js
localStorage.setItem('onair-supabase-config', JSON.stringify({
  url: 'https://<ref-de-qa>.supabase.co',
  anonKey: '<chave-publica-de-qa>'
}));
location.reload();
```

Para limpar: `localStorage.removeItem('onair-supabase-config')`. Isso é apenas
para QA local; qualquer pessoa com acesso ao navegador lê essa chave, e um XSS
também. Não use o projeto de produção nesse fluxo.

Também é possível configurar por meta tags no `<head>` (útil para testes de
hospedagem sem editar o JS):

```html
<meta name="onair-supabase-url" content="https://<ref>.supabase.co">
<meta name="onair-supabase-anon-key" content="<chave-publica>">
```

A prioridade é: `window.ONAIR_SUPABASE` → meta tags → `localStorage`. A primeira
fonte **completa** vence; uma fonte vazia ou parcial não bloqueia a seguinte.

### 4.3 GitHub: variables, secret e workflow manual

Em **Settings → Secrets and variables → Actions**:

| Tipo | Nome | Valor |
|---|---|---|
| Variable | `SUPABASE_URL` | `https://<ref>.supabase.co` |
| Secret | `SUPABASE_ANON_KEY` | chave pública (`sb_publishable_...` ou anon JWT) |

A chave é pública por design e **vai aparecer no artifact publicado**; ela fica
como secret para não exigir edição manual do arquivo e para não aparecer em
logs/forks. Quem protege os dados é a RLS. O workflow a injeta via ambiente,
não via linha de comando.

Em **Settings → Environments → github-pages**:
- adicione **Required reviewers** com o Wesley;
- limite **Deployment branches** à `main` (ou à branch de release aprovada).

Depois: **Actions → "Pages com Supabase (manual)" → Run workflow**.

- `deploy = false` (padrão): roda `npm test`, gera `supabase-config.js`, valida
  com `--check` e sobe o artifact. **Não altera o site publicado.**
- `deploy = true`: depois do job de build, o job `deploy` aguarda a aprovação do
  environment e só então chama `actions/deploy-pages`.

O workflow **não** tem gatilho `push`/`pull_request`: nada publica sozinho na
`main`. Ele também não muda a configuração oficial de Pages do repositório. Se a
fonte do Pages ainda for "Deploy from a branch", use apenas o artifact para
inspeção; `deploy-pages` só funciona quando o Pages está configurado para GitHub
Actions. A troca da fonte oficial é uma decisão separada do Wesley.

### 4.4 Validar a conectividade

Com `supabase-config.js` gerado (ou `SUPABASE_URL` + `SUPABASE_ANON_KEY` no
ambiente):

```bash
node tools/online/check-supabase.mjs
```

O script faz somente:
- `GET <url>/auth/v1/health`
- `GET <url>/rest/v1/`

com `apikey` e `Authorization: Bearer <chave_publica>`, timeout padrão de 10 s
(`--timeout 5000` para ajustar). Ele não envia e-mail, não grava nada e não
imprime a chave. Sai com código `1` se não houver configuração válida ou se algum
endpoint falhar.

## 5. Validação mínima antes de dizer que o online "funciona"

Checklist honesto, na ordem:

- [ ] `npm test` verde no commit que será publicado.
- [ ] `node tools/online/configure-supabase.mjs --check` retorna `OK` com a URL
      e a chave públicas reais.
- [ ] `node tools/online/check-supabase.mjs` retorna `OK` nos dois endpoints.
- [ ] `npm run dev`, abrir `http://localhost:8080`, conferir no DevTools que
      **nenhuma** chamada ao Supabase acontece antes de o jogador abrir a conta.
- [ ] Login por OTP: pedir código, receber no e-mail, verificar e recarregar a
      página mantendo a sessão.
- [ ] Sincronização: dois navegadores/perfis, mesma conta, progresso converge;
      conta diferente não vê dados da outra.
- [ ] RLS: com a chave pública, tentar escrever em `leaderboard_entries` ou
      alterar `career_progress` de outro usuário e receber negação.
- [ ] `service_role`: confirmar que não existe no artifact, no `supabase-config.js`,
      no `index.html` nem em nenhum módulo de `src/`.
- [ ] Ranking: só considerar oficial depois de executar o
      [plano de QA](qa-plan.md) com evidências e uma partida real verificada.

Os testes estáticos do repositório provam contratos, não provam OTP, SMTP,
entrega de e-mail, CORS real ou ranking. Não declare "login público" ou "ranking
seguro" sem os passos acima.

## 6. Segurança e operação

1. **Chave pública não é segredo.** `anon`/publishable pode aparecer no JS e no
   artifact; ela só tem os poderes que a RLS concede. Não tente escondê-la.
2. **Service role é root.** Nunca no navegador, nunca no GitHub Pages, nunca em
   `supabase-config.js`, nunca em issue/log. Só em secrets das functions.
3. **Rotação.** Se a chave pública vazar, rotacione no painel e rode o workflow
   de novo. Se a service role vazar, rotacione imediatamente, atualize o secret
   da function e audite os logs.
4. **RLS é a fronteira.** Revise `supabase/migrations/0002_rls.sql` e os testes
   de `tests/supabase.test.mjs` antes de qualquer mudança de tabela/policy.
5. **LocalStorage de QA** é conveniência de desenvolvimento, não canal de
   configuração de produção. Não publique instruções que peçam ao jogador para
   colar chave no console.
6. **Cache do Pages.** Depois de trocar a URL/chave, o navegador pode manter o
   `supabase-config.js` antigo; faça hard reload e confirme o hash do arquivo.
7. **Rollback rápido.** Restaure `supabase-config.js` para `null` e publique de
   novo; o jogo volta ao modo visitante sem perder o progresso local. O banco
   remoto não é apagado por esse rollback.

## 7. Limites e o que ainda falta para o deploy real

| Pendência | Situação |
|---|---|
| Projeto hospedado | **Não criado.** Este runbook prepara, mas não executa a criação. |
| Migrations no projeto | **Não aplicadas** em nenhum projeto externo; `db push` é o primeiro passo real. |
| Edge Functions | **Não publicadas**; `start-run` e `submit-run` precisam de deploy e teste com JWT real. |
| SMTP/OTP público | **Não validado.** Exige domínio verificado, remetente, templates e teste de entrega (inclusive spam). |
| Ranking/XP oficiais | A rotina transacional `apply_verified_run` existe na migration `0004_rewards.sql`, mas **está pendente de validação em projeto hospedado**. Até o QA real, trate ranking/XP como não comprovados. |
| Sincronização entre dispositivos | Serviços existem, mas não há evidência de dois navegadores reais convergindo. |
| CORS/redirect | Dependem das URLs configuradas no painel; o código já está preparado. |
| Deploy oficial do Pages | O workflow é manual e não altera a fonte oficial. A troca para GitHub Actions precisa de decisão e aprovação do Wesley. |
| `config.toml` | O repositório tem `config.jsonc` de referência; o CLI pode exigir `supabase init` para criar `config.toml`. |

Enquanto esses itens não estiverem fechados, o site publicado deve continuar
sendo apresentado como **modo visitante** (progresso local), não como "conta
online completa".

## 8. Diagnóstico rápido

| Sintoma | Causa provável | Ação |
|---|---|---|
| Jogo abre, mas nunca mostra conta online | `supabase-config.js` está `null` ou inválido | Rode `--check`; confira o console e o arquivo publicado |
| `configure` recusa a chave | É `service_role`, `sb_secret_*` ou `sbp_*` | Use a chave pública do projeto |
| `check-supabase` falha em `auth/v1/health` | URL errada, projeto pausado ou rede | Confira o project ref e o status no painel |
| `check-supabase` falha em `rest/v1/` com 401 | Chave pública errada ou API desabilitada | Confira Settings → API e a chave publishable |
| OTP não chega | SMTP não configurado, domínio não verificado ou rate limit | Veja Auth → Emails/Logs e o provedor de e-mail |
| Link do e-mail cai em localhost | Site URL/redirect URLs errados | Corrija Authentication → URL Configuration |
| `deploy-pages` falha | Pages não está configurado para Actions ou environment sem aprovação | Use só artifact ou ajuste a fonte do Pages com o Wesley |

## 9. Referências

- [Arquitetura online](README.md)
- [Schema e contratos](schema.md)
- [Segurança](security.md)
- [Setup local](local-setup.md)
- [Plano de QA](qa-plan.md)
- [Fundação Supabase](../../supabase/README.md)
