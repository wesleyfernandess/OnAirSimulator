# Segurança, threat model e privacidade (arquitetura online)

> **Escopo:** o modelo de segurança abaixo combina o que **já existe no repositório**
> (migrations 0001–0005, RLS, grants, view pública, Edge Functions, serviços e testes
> estáticos/SQL local) com o que ainda depende de **projeto Supabase hospedado**.
> As tabelas e funções abaixo são reais; a execução em produção não foi feita e não
> há evidência de OTP público, SMTP, sincronização entre dispositivos ou ranking com
> dados reais. Partes marcadas como *proposto* continuam sendo desenho.
>
> Este documento não substitui revisão de segurança independente nem parecer jurídico.

## 1. Ativos e fronteiras de confiança

Ativos a proteger:

- conta do jogador e sessão (e-mail, token, refresh token);
- integridade da carreira: XP, dinheiro, nível, estrelas, lucro e partidas;
- integridade do ranking e dos resultados por fase;
- bancadas salvas e preferências;
- chave administrativa (`service role`) e demais segredos;
- disponibilidade/custo do projeto (e-mail, Edge Functions, banco, egress);
- dados pessoais (e-mail, apelido, logs) e imagem do projeto.

Fronteiras:

```
[ navegador não confiável ] --HTTPS--> [ Auth / PostgREST / Edge Functions ]
                                              |
                                              v
                                    [ Postgres + RLS + segredos ]
```

Tudo que chega do navegador é **não confiável**, inclusive:

- `localStorage` (o jogador pode editar XP, dinheiro, estrelas e cabos);
- corpo da requisição, headers, ids, versões, timestamps e `client_submission_id`;
- respostas exibidas na interface (nomes, apelidos, conteúdo de cenários).

## 2. Invariantes de segurança

1. **Negar por padrão:** toda tabela exposta tem RLS habilitado e nenhuma policy ausente.
2. **Servidor é autoridade:** XP, dinheiro, custo, estrelas e ranking são recalculados; nunca
   aceitos como número pronto do cliente.
3. **Escrita de placar não é livre:** `authenticated` não recebe `INSERT/UPDATE/DELETE` direto nas
   tabelas de resultado; usa RPC/Edge Function validada.
4. **`service role` só no servidor:** nunca em HTML, JS, repositório, issue, print ou log.
5. **Idempotência:** toda submissão tem chave única; replay não soma pontos.
6. **Limites antes da lógica:** tamanho, quantidade de itens, taxa e tempo são verificados antes
   de parsear/validar o domínio.
7. **PII fora do público:** ranking e perfis públicos não expõem e-mail, id interno, token ou
   metadados de sessão.
8. **Visitante é offline:** nenhuma chamada de rede sem ação explícita de login.
9. **Falha fechada:** erro de validação rejeita a submissão; erro de infraestrutura não promove
   resultado parcial.
10. **Segredos rotacionáveis:** chaves podem ser trocadas sem reescrever o frontend.

## 3. Threat model STRIDE

| STRIDE | Ameaça | Cenário concreto | Impacto | Mitigação obrigatória | Estado |
|---|---|---|---|---|---|
| Spoofing | Sequestro de conta | XSS/sessão roubada; link de retorno aberto; e-mail comprometido | Acesso à conta e ao save | CSP, allowlist de redirect, PKCE, sessão curta/refresh rotativo, aviso de novo dispositivo | Projetado |
| Spoofing | Enumeração de e-mails | Respostas diferentes para conta existente/inexistente | Vazamento de e-mail | Resposta genérica, mesmo status/tempo, rate limit | Projetado |
| Tampering | XP/dinheiro/resultados | Editar `onair-carreira-v1` ou chamar REST direto | Ranking falso, progressão indevida | Recalcular no servidor; RPC-only; sem colunas mutáveis de total | Projetado |
| Tampering | Ranking inválido | Enviar cabo impossível, item inexistente, custo mentido | Placar inválido | Reconstruir grafo, catálogo server-side, versão fixada, rejeitar desconhecidos | Projetado |
| Tampering | Replay de submit | Repetir request válido para ganhar partidas/XP | Inflação de estatística | `client_submission_id` único, resultado idempotente, máximo por fase | Projetado |
| Repudiation | Negar autoria | Jogador diz que não enviou a partida | Disputa de ranking | Log de submissão com id, versão e horário do servidor; retenção definida | Projetado |
| Information disclosure | Acesso cruzado entre usuários | Trocar `user_id` na URL/REST e ler carreira alheia | Privacidade e integridade | RLS `user_id = auth.uid()`, testes A/B/anon, ids opacos | Projetado |
| Information disclosure | Vazamento de e-mail | Perfil público, view de ranking, mensagem de erro, log | Dano LGPD, spam | Não expor coluna; views sanitizadas; erros genéricos; logs redigidos | Projetado |
| Information disclosure | `service role` no frontend | Chave em bundle, source map, print ou repo | Comprometimento total | Só secret de Edge Function; varredura de segredos; rotação imediata | Projetado |
| Denial of service | Payload excessivo | JSON gigante, milhares de cabos/equipamentos, string enorme | Custo, timeout, indisponibilidade | Limite de bytes/itens/profundidade; rejeitar cedo; timeout; paginação | Projetado |
| Denial of service | Abuso de OTP | Bombardeio de e-mails, brute force de código | Custo e bloqueio de vítima | Limite por e-mail/IP, cooldown, captcha, expiração, tentativas, monitoramento | Projetado |
| Elevation of privilege | RLS mal escrita | `using (true)`, policy só para `SELECT`, view sem `security_invoker` | Escrita/leitura indevida | Default deny, matriz de testes, revisão de views, grants mínimo | Projetado |
| Elevation of privilege | Função `SECURITY DEFINER` insegura | `search_path` manipulável, execução pública | Escalar para owner | `set search_path = ''`, qualificar objetos, `revoke public`, validar `auth.uid()` | Projetado |
| Tampering | XSS armazenado | Apelido ou cenário futuro com `<img onerror=...>` | Roubo de sessão/ações | Escape na renderização, CSP, validação de charset/tamanho, sem `innerHTML` cru | Projetado |
| Spoofing | CSRF | Requisição cross-site com sessão | Alteração indevida | `SameSite`, PKCE, verificação de origem nas funções, token de sessão | Projetado |
| Tampering | Supply chain | CDN/script comprometido | Execução arbitrária | Versões fixas, SRI, CSP, dependências mínimas | Projetado |

## 4. Cenários obrigatórios (os oito pedidos)

### 4.1 Manipulação de XP, dinheiro e resultados

Superfície: `localStorage`, DevTools, chamadas diretas ao PostgREST, RPC e Edge Function.

Mitigação:

- O cliente envia **somente** a montagem (ids, cabos, fase, versão) e a chave de idempotência.
- O servidor reconstrói o grafo com os dados oficiais e calcula ativos, no ar, requisitos, custo,
  verba, lucro e estrelas verificáveis.
- XP/nível/dinheiro são **derivados** dos melhores resultados por fase; não há `UPDATE career SET
  xp = ...` disponível ao jogador.
- Mesmo que o jogador edite o save local, o espelho é sobrescrito pelo canônico ao sincronizar.
- Migração de save local passa por validação e limite; o servidor não aceita "melhor lucro" sem
  uma submissão correspondente.

Teste: A tenta gravar XP alto por REST e por RPC; ambas devem falhar ou ser ignoradas.

### 4.2 Acesso cruzado entre usuários

Superfície: `user_id` em query/body, ids previsíveis, joins, views, funções.

Mitigação:

- RLS em todas as tabelas, comparando `user_id` com `auth.uid()`.
- Ids opacos (UUID) e nunca usados como autorização.
- Views públicas com colunas mínimas e `security_invoker` quando aplicável.
- Funções que recebem id de recurso verificam dono **no banco**, não no cliente.
- Resposta 404/403 consistente para não confirmar existência de recurso alheio.

Teste: usuário B tenta ler/alterar carreira, bancada e submissões de A por REST e por função.

### 4.3 `service role` no frontend

Superfície: bundle JS, `index.html`, source maps, config pública, repositório, prints, CI.

Mitigação:

- A chave administrativa só existe em variável de ambiente da Edge Function.
- O frontend recebe apenas a chave pública (`anon`/publishable), que depende de RLS.
- `.env*` e configs locais no `.gitignore` **antes** de criar qualquer arquivo.
- Varredura de segredos no CI e proibição de `service_role` em `src/`, `index.html` e docs.
- Se houver suspeita: rotacionar a chave, revisar logs, invalidar sessões e auditar alterações.

Teste: grep no site publicado e no repositório; nenhum segredo; tentar usar a chave pública para
escrever em tabela protegida deve falhar.

### 4.4 Payload excessivo

Superfície: JSON de bancada, arrays de equipamentos/cabos, strings de apelido, importação em lote.

Mitigação:

- Limite de bytes no corpo (ex.: algumas centenas de KB) e de itens (equipamentos, cabos, fases).
- Limite de profundidade e de tamanho de string; rejeitar campos desconhecidos ou aninhamento
  inesperado.
- Validar antes de percorrer o grafo; usar timeout e orçamento de CPU.
- Importação em lote com limite de fases e tamanho total; processar em blocos.
- Erro 413/422 sem ecoar o payload.

Teste: enviar 10 MB, 100 mil cabos, string de 1 MB e JSON profundamente aninhado; todos rejeitados
sem gravar e sem derrubar a função.

### 4.5 Replay de submit

Superfície: repetição de request válido, retry de rede, fila offline, troca de `client_submission_id`.

Mitigação:

- `client_submission_id` UUID gerado no cliente e único por jogador; restrição no banco.
- A função retorna o resultado já gravado para o mesmo id (200 idempotente), sem somar de novo.
- Resultados são "melhor de", não acumulativos por envio; `plays` só incrementa em submissão nova.
- Rate limit por conta/fase e janela de tempo.
- Rejeitar ids ausentes, malformados ou reutilizados com conteúdo diferente (hash do conteúdo).

Teste: enviar duas vezes o mesmo corpo; XP, dinheiro e `plays` não mudam na segunda vez.

### 4.6 XSS em nomes e cenários

Superfície: apelido, nome de exibição, futuros cenários criados por usuário/professor, mensagens
de erro refletidas.

Mitigação:

- Renderizar texto com escape (o jogo já usa escape em vários pontos; manter o padrão).
- Evitar `innerHTML` com dado de usuário; quando inevitável, sanitizar com allowlist.
- CSP restritiva (`script-src 'self'`; sem `unsafe-inline` quando possível), `nosniff`,
  `Referrer-Policy`, `frame-ancestors`.
- Validar tamanho e charset no servidor; bloquear controle e tags; moderação de apelidos.
- Não refletir payload em página de erro.

Teste: apelido `"><img src=x onerror=alert(1)>` deve aparecer como texto, sem executar; CSP
bloqueia script inline.

### 4.7 Vazamento de e-mail

Superfície: tabela de perfis, view de ranking, endpoint de busca, logs, mensagens de Auth,
exportação, prints de QA.

Mitigação:

- E-mail só na tabela privada de conta, com RLS e coluna não exposta em view pública.
- Ranking usa apelido; se não houver apelido, "Jogador" + identificador aleatório, nunca e-mail.
- Erros de Auth genéricos; não diferenciar "conta existe" de "e-mail enviado".
- Logs sem e-mail/token; mascarar quando necessário.
- Exportação entrega os dados ao próprio dono, com sessão válida.

Teste: inspecionar JSON de ranking/perfil público e respostas de erro; nenhum e-mail.

### 4.8 Abuso de OTP

Superfície: endpoint de envio, reenvio, verificação, criação de contas, custo de SMTP.

Mitigação:

- Limite por e-mail, por IP e global; cooldown de reenvio; captcha após anomalia.
- Código curto de expiração e poucas tentativas; invalidar após sucesso.
- Resposta uniforme e tempo constante; não revelar se a conta existe.
- Monitorar taxa de envio/falha e alertar; bloquear domínios descartáveis se necessário.
- Desabilitar cadastro público se o projeto não quiser conta aberta.
- SMTP externo com quota e alerta de custo.

Teste: 20 envios seguidos para o mesmo e-mail e para e-mails distintos; deve haver bloqueio/
cooldown, sem custo descontrolado; código errado não autentica.

## 4A. Estado implementado (2026-12-05)

### 4A.1 Chaves e quem pode vê-las

| Chave | Onde fica | Pode aparecer no navegador? |
|---|---|---|
| `anon` / `sb_publishable_...` | `supabase-config.js` gerado, meta tags, `localStorage` de QA | **Sim**, por design; poderes limitados pela RLS |
| `service_role` / `sb_secret_*` | somente secrets das Edge Functions (`SUPABASE_SERVICE_ROLE_KEY`) | **Nunca** |
| `sbp_*` (personal access token) | somente CLI/painel do operador | **Nunca** |
| SMTP, JWT secret, connection string | painel/secret manager; `.env.local` local e ignorado | **Nunca** |

`tools/online/configure-supabase.mjs` recusa `service_role`, `sb_secret_*` e `sbp_*`
antes de gravar; `tests/supabase-boot.test.mjs` cobre a recusa. O arquivo
versionado `supabase-config.js` fica com `null`. Rotação: chave pública → trocar
no painel e regerar config; secret administrativa → rotacionar, atualizar secrets
das functions, invalidar sessões e auditar logs.

### 4A.2 RLS implantada

`0002_rls.sql` habilita RLS em todas as tabelas públicas. Leitura do próprio
`user_id` em `profiles`, `career_progress`, `phase_progress`, `mode_progress`,
`player_achievements`, `game_runs`, `bench_saves`, `saved_designs` e `reports`.
`career_progress`, `phase_progress`, `game_runs`, `leaderboard_entries` e
`player_achievements` não têm policy de escrita para `authenticated`; grants são
explícitos e mínimos. `leaderboard_entries` não é legível pelo cliente: apenas a
view `public.leaderboard` (sem e-mail, `user_id` ou tokens) recebe `select` para
`anon` e `authenticated`.

`supabase/tests/rls.sql` e `supabase/tests/security.sql` exercitam duas personas
(A e B) e anônimo: isolamento de leitura, tentativa de escrita cruzada, tentativa
de `INSERT` direto em `leaderboard_entries`, grants e `search_path` de
`apply_verified_run`.

### 4A.3 Funções privilegiadas e `search_path`

`handle_new_user`, `add_class_owner_membership`, `is_class_owner`,
`is_class_member`, `set_updated_at` e as validações JSONB são internas: uso de
`security definer` apenas onde necessário, `set search_path = ''` e objetos
qualificados. `revoke ... from public, anon, authenticated` é explícito.

`apply_verified_run` (0004, substituída pela 0005) é `security definer`,
executável somente por `service_role`, com `set search_path = ''` na versão 0005,
lock por `run_id` e por `user_id` e idempotência por `rewards_applied_at`.

### 4A.4 Anti-cheat de bancada e versão

Além de reconstruir o grafo com o motor oficial, `submit-run` rejeita equipamento
fixo fora do `venue` da fase (`unexpected_venue_equipment`) e exige que
`game_versions.catalog_hash`/`phases_hash` batam com o bundle
(`version_mismatch`). Linhas legadas com hash nulo são aceitas; a ferramenta
`tools/online/register-game-version.mjs` registra hashes concretos sem tocar em
credenciais. Detalhes em [rewards.md](rewards.md).

### 4A.5 Retenção, exportação e exclusão

**Requisito, não implantação.** Nenhuma Edge Function de exportação/exclusão
existe ainda. Antes do lançamento público:

- exportar somente dados do próprio `auth.uid()`, com link de curta duração e sem
  expor tokens; formato legível (perfil, carreira, fases, bancadas, partidas);
- excluir mediante confirmação explícita, removendo dados pessoais e resultados;
  manter apenas agregado anônimo se houver base legal documentada;
- registrar o que permanece em backups e por quanto tempo (janela de expiração);
- publicar aviso de privacidade com controlador/contato reais (sem placeholder);
- definir retenção de conta inativa e regra para menores antes de abrir turmas.

Abaixo, as seções 5 em diante descrevem o modelo original; onde dizem "proposta",
trate como requisito a validar, não como evidência de execução.

## 5. Autorização e RLS (modelo proposto)

Nomes de tabelas abaixo são genéricos; a implementação real usa os nomes de
`supabase/migrations/0001_initial.sql` (por exemplo `submissions` = `game_runs`,
`ranking_public` = view `leaderboard`).

| Tabela/visão (proposta) | `anon` | Dono autenticado | Outro autenticado | `service_role` |
|---|---|---|---|---|
| `profiles` | nada | select do próprio; update limitado de apelido/preferências | nada | bypass |
| `career_phase_best` | nada | select do próprio | nada | bypass |
| `submissions` | nada | select do próprio | nada | insert/select |
| `benches` | nada | CRUD do próprio, com limite de tamanho | nada | bypass |
| `ranking_public` (view) | select sanitizado | select sanitizado | select sanitizado | bypass |
| `rate_limits`/auditoria | nada | nada | nada | função apenas |

Regras de implementação:

- `alter table ... enable row level security` em todas; nenhuma policy `using (true)` para escrita.
- Conceder `select` nas colunas necessárias; revogar escrita direta nas tabelas de resultado.
- Preferir RPC/Edge Function com validação para mutações de carreira.
- `security definer` só quando necessário, com `set search_path = ''`, objetos qualificados e
  `revoke execute from public, anon`.
- Views: usar `security_invoker = true` (ou expor apenas dados agregados) para não furar RLS.
- Não confiar em `user_id` enviado pelo cliente; derivar de `auth.uid()`.
- Testar com três personas: anônimo, usuário A e usuário B.

Esboço **ilustrativo** (não é migração e não deve ser copiado sem revisão):

```sql
-- ESBOÇO: não existe no repositório.
alter table public.benches enable row level security;
create policy "dono le a propria bancada"
  on public.benches for select
  using (user_id = auth.uid());
```

Checklist de revisão de RLS:

- [ ] RLS habilitado em todas as tabelas do schema exposto.
- [ ] Nenhuma tabela sem policy de `SELECT`/`INSERT`/`UPDATE`/`DELETE` conforme o caso.
- [ ] Nenhuma policy compara com valor vindo do body.
- [ ] Nenhuma view pública sem tratamento de RLS.
- [ ] Nenhuma função `security definer` executável por `anon`.
- [ ] Teste automatizado A/B/anon no CI ou no QA manual com evidência.

## 6. Edge Functions (contratos propostos)

Todas exigem `Authorization` válido, limite de taxa, limite de corpo, timeout e logs sem PII.

### `submit-run`

Entrada (mínima):

```json
{
  "phaseId": "f1-forum",
  "rulesVersion": "2026-…",
  "clientSubmissionId": "uuid",
  "state": { "devices": [], "cables": [] }
}
```

Passos: autenticar → limitar → validar schema/tamanho → carregar fase/catálogo oficiais →
reconstruir e avaliar → comparar com melhores atuais → gravar submissão + atualizar melhores em
transação → devolver resultado canônico (nunca o total enviado pelo cliente).

Rejeições: fase inexistente/inativa, versão incompatível, item/cabo inválido, requisito não
cumprido, payload grande, taxa excedida, id de submissão inválido.

### `import-local`

Recebe um lote pequeno de saves normalizados. Valida cada fase, aplica as mesmas regras de
`submit-run` (ou aceita apenas como "melhores" sem gerar ranking), é idempotente por lote e
devolve o que foi aceito/rejeitado. Nunca importa XP/dinheiro como total.

### `export-data` e `delete-account`

- Exportação: apenas dados do próprio `auth.uid()`, formato legível, com expiração do link.
- Exclusão: confirmação explícita, remove dados pessoais e resultados; manter apenas o mínimo
  legal/agregado, documentado. Prever falha parcial e repetição idempotente.

### Regras comuns

- Não usar `eval`, `Function` ou concatenação de SQL.
- Não devolver stack trace, SQL, nome de tabela ou e-mail em erro.
- Não aceitar `userId` do body quando `auth.uid()` existe.
- Versionar o código e registrar `rulesVersion` na submissão.

## 7. Validação de ranking (resumo executável)

Ordem de checagens:

1. Sessão válida e e-mail verificado (se a política exigir).
2. Taxa e tamanho.
3. Fase e versão.
4. Estrutura: ids únicos, cabos com pontas existentes, `out → in`, mesmo tipo, uma ligação por
   porta, sem auto-ligação.
5. Ativação: entradas obrigatórias energizadas; utilitários não carregam sinal.
6. Caminho até `internet` e requisitos da fase (incluindo orçamento).
7. Custo com preços do catálogo do servidor.
8. Estrelas **verificáveis** e atualização de "melhor".
9. Gravação idempotente.

Não aceitar do cliente: estrelas, XP, dinheiro, nível, custo, lucro, verba, `mistakes`,
`plays`, timestamps. A limitação de `mistakes` está explicada no [README](README.md#7-ranking-validado-no-servidor).

## 8. Segredos e configuração

- `anon`/publishable: pública por desenho; não é segredo, mas deve ser a única no frontend.
- `service_role`: secreta, somente em Edge Function/CI administrativo; rotação documentada.
- SMTP: usuário/senha no painel/secret manager; nunca no repositório.
- JWT secret, chaves de terceiros e connection strings: nunca em `.env` versionado.
- `.gitignore` deve cobrir `.env*`, `*.local`, configs de CLI e dumps antes de qualquer uso.
- Logs não podem conter tokens, cookies, e-mail completo ou payload bruto.
- Ao trocar chave: revogar a antiga, atualizar secrets, invalidar sessões se necessário.

## 9. XSS, CSP e conteúdo não confiável

- Escapar todo texto interpolado; preferir `textContent` a `innerHTML`.
- Sanitizar HTML apenas se houver conteúdo rico; caso contrário, proibir tags.
- CSP mínima: `default-src 'self'`; `connect-src` só para o domínio do projeto; `img-src` para
  assets locais; `frame-ancestors 'none'`; `object-src 'none'`.
- `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`.
- Validar apelido no servidor: comprimento, caracteres permitidos, sem URLs, sem HTML.
- Conteúdo futuro de cenários/professor é não confiável por padrão e exige moderação.

## 10. Limites, abuso e disponibilidade

- Rate limit por conta, IP e fase; backoff e alerta.
- Limite de bytes/itens em todas as funções; timeout curto.
- Paginação e cache no ranking; evitar varredura completa por visitante.
- Turnstile/captcha para OTP e criação de conta quando houver abuso.
- Monitorar: envios de OTP, falhas de login, p95 de função, rejeições de validação, egress e
  custo de SMTP.
- Plano gratuito pode pausar o projeto; o site estático deve continuar jogável e explicar que o
  online está indisponível.

## 11. Privacidade e LGPD (requisitos, não conformidade declarada)

Este projeto **não declara conformidade LGPD**. O texto abaixo lista requisitos a validar com o
responsável jurídico antes do lançamento.

| Dado | Finalidade | Base a avaliar | Retenção proposta | Onde |
|---|---|---|---|---|
| E-mail | Login OTP e identificação da conta | Execução de contrato/consentimento | Enquanto a conta existir | Auth/banco privado |
| Apelido | Ranking e identificação pública | Consentimento/legítimo interesse | Enquanto a conta existir | Perfil/ranking |
| Progresso e submissões | Salvar carreira e validar ranking | Execução de contrato | Enquanto a conta existir | Banco |
| Logs/IP | Segurança, abuso e diagnóstico | Legítimo interesse | Período curto, definido | Provedor/logs |
| Preferências | Layout e conforto | Consentimento/necessário | Local ou conta | LocalStorage/banco |

Princípios:

- **Minimização:** não pedir nome real, telefone, documento, endereço, nascimento ou localização.
- **Finalidade:** não usar e-mail para marketing sem opt-in separado.
- **Transparência:** aviso de privacidade antes do primeiro login, com controlador, contato,
  subprocessadores, região e direitos. Não inventar contato; o responsável deve preencher.
- **Direitos:** acesso, correção, portabilidade, eliminação e informação; exportar/excluir pela
  própria conta ou por canal definido.
- **Exclusão:** remover dados pessoais e resultados; documentar o que permanece agregado/legal e
  por quanto tempo; backups têm janela de expiração.
- **Transferência internacional:** escolher região e documentar subprocessadores (Supabase, SMTP,
  CDN/hospedagem). Avaliar cláusulas contratuais.
- **Menores:** o público pode incluir estudantes; evitar coleta de idade e prever consentimento
  de responsável quando aplicável. Modo professor/turma exige acordo institucional e revisão.
- **Segurança:** RLS, menor privilégio, criptografia em trânsito, segredos protegidos, acesso
  administrativo restrito e auditoria.
- **Incidentes:** processo de detecção, contenção, avaliação de risco, comunicação ao titular/
  autoridade quando cabível, registro e melhoria.
- **Cookies/storage:** localStorage é essencial para o jogo; Auth usa storage para sessão.
  Divulgar; não adicionar analytics de terceiros sem base e consentimento quando necessário.
- **Encarregado/DPO e controlador:** definir antes do lançamento; não usar placeholders em
  produção.

## 12. Operação, logs e resposta a incidentes

- Logs estruturados com id de requisição, resultado e latência; sem e-mail/token/payload.
- Alertas: picos de OTP, falha de SMTP, aumento de rejeições, erros 5xx, custo e projeto pausado.
- Runbook de incidente: conter (rotacionar chave/desabilitar signup), avaliar escopo, corrigir,
  comunicar e registrar.
- Acesso ao painel Supabase com MFA e menor número de pessoas.
- Revisão periódica de policies e de dependências.
- Antes de cada deploy de regra/catálogo: testar paridade do motor e versionar a mudança.

## 13. Checklist de go-live de segurança

- [ ] projeto, região e subprocessadores definidos;
- [ ] RLS revisada e testada com A, B e anônimo;
- [ ] funções com auth, limite, timeout e idempotência;
- [ ] validação server-side de partida e ranking;
- [ ] nenhuma chave secreta no frontend/repo/histórico;
- [ ] SMTP próprio, domínio verificado e limites monitorados;
- [ ] CSP/cabeçalhos e escape de conteúdo revisados;
- [ ] e-mail fora de ranking/perfil público/logs;
- [ ] exportação, exclusão e aviso de privacidade publicados;
- [ ] plano de resposta a incidente e contatos definidos;
- [ ] evidências de QA anexadas e revisadas por outra pessoa.

## 14. O que foi e o que não foi testado

**Testado sem projeto hospedado:** migrações e grants por inspeção e testes
estáticos; bundle do motor com todas as fases de referência; `submit-run` com
dublê Node e motor real; guards de venue/versão; idempotência e serialização da
RPC por SQL local (`rewards.sql`, `security.sql`); ausência de segredos em fontes
versionadas. `tests/supabase-security.test.mjs` cobre esses contratos sem rede.

**Não testado contra projeto real:** RLS com sessões JWT reais, OTP/SMTP, CORS,
CSP em produção, rate limit, XSS em navegador, replay HTTP, payload excessivo,
concorrência entre duas sessões e exportação/exclusão. Não há evidência de
logins públicos nem de ranking com dados reais. Até que o [qa-plan.md](qa-plan.md)
seja executado e revisado por outra pessoa, esses itens são **requisitos**, não
garantias.

### 14.1 Auditoria de segredos no histórico Git

Em 2026-12-05, `git log --all -S 'service_role'` e `-S 'sb_secret'` retornaram
apenas commits de documentação/configuração (`785610d`, `195ff6f`, `eda57bc`),
todos com menção a nomes de variáveis ou recusa de chaves administrativas —
nenhum valor real. `git grep -E 'eyJ[A-Za-z0-9_-]{20,}|sb_secret_[A-Za-z0-9]{20,}'`
em fontes versionadas não encontrou chaves. Projeto hospedado, se criado, exige
nova auditoria antes de cada publicação.
