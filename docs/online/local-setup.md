# Runbook: configurar o online fora do repositório

> **Status:** plano de configuração **não executado**. Nenhum projeto Supabase foi criado, nenhuma
> migração foi aplicada e nenhum e-mail real foi enviado. Este documento existe para o responsável
> executar depois, com credenciais próprias, sem colocá-las no repositório.
>
> **Nunca** cole chaves, tokens, connection strings ou dados pessoais neste arquivo, em issues,
> prints ou commits.

## 1. Decisões antes de criar qualquer coisa

| Decisão | Opções | Observação |
|---|---|---|
| Região | mais próxima dos jogadores | Afeta latência e transferência internacional (LGPD) |
| Login | código OTP, link mágico ou ambos | Escolher um fluxo e testar de ponta a ponta |
| Cadastro | aberto ou somente convidados | Fechar signup reduz abuso, mas complica turmas |
| Apelido | obrigatório ou opcional | Ranking não pode usar e-mail |
| SMTP | provedor externo | O SMTP interno do Supabase é só para teste |
| Ranking | custo, estrelas verificáveis ou outro | Não prometer 3ª estrela sem log de erros |
| Retenção | conta inativa, logs, backups | Definir com responsável jurídico |
| Responsável | controlador, contato, DPO | Preencher a política de privacidade |

Sem essas decisões, não criar tabelas definitivas: mudar depois custa migração e QA.

## 2. Pré-requisitos

- Conta no Supabase sob responsabilidade do projeto (não criar em nome de terceiros).
- Node.js e npm instalados (o site não tem build, mas a CLI usa Node).
- Supabase CLI instalada pela documentação oficial.
- Docker Desktop para desenvolvimento local (`supabase start`), se for usar stack local.
- Um provedor de SMTP com domínio próprio e acesso a DNS.
- Dois e-mails de teste **não pessoais** (aliases ou caixas descartáveis controladas).
- Navegadores/perfis separados para o QA (ver [qa-plan.md](qa-plan.md)).

## 3. Criar o projeto (ação externa, manual)

1. Criar o projeto no painel do Supabase, na região decidida.
2. Guardar o `project-ref` e a senha do banco em cofre de senhas — nunca no repositório.
3. Copiar apenas a chave pública (`anon`/publishable) para a configuração do site.
4. **Não** copiar a chave `service role` para lugar nenhum além dos secrets das funções.
5. Ativar MFA na conta administrativa e limitar quem tem acesso.
6. Anotar a data e o responsável pela criação na evidência do QA.

Nada disso é feito por este repositório. Se você está lendo isto no CI, não tente criar projeto
automaticamente.

## 4. CLI, estrutura e migrações

Com a CLI autenticada:

```bash
supabase login
supabase init
supabase link --project-ref <PROJECT_REF>
supabase migration new <nome_da_migracao>
supabase db push
```

Regras:

- Toda mudança de schema nasce em `supabase/migrations/`, versionada.
- Nunca editar o banco de produção à mão no painel sem registrar a migração correspondente.
- Nunca commitar `supabase/.temp/`, dumps, `.env*`, `*.local` ou credenciais.
- Antes de criar qualquer `.env`, adicionar `.env*` ao `.gitignore` (o `.gitignore` atual ainda
  não cobre isso).
- Testar migração em projeto/local descartável antes de produção.
- Fazer backup/export antes de migração destrutiva.

Ordem sugerida de migrações (quando o desenho for aprovado):

1. extensões e tipos;
2. perfis;
3. melhores resultados por fase;
4. bancadas;
5. submissões + índices/restrições de idempotência;
6. rate limit/auditoria;
7. policies de RLS e grants;
8. views públicas de ranking;
9. funções SQL/RPC;
10. seeds de catálogo/fases **somente** se o servidor for a fonte oficial.

Nomes de tabelas e colunas são decisão de implementação; o modelo de segurança está em
[security.md](security.md).

## 5. Configurar Auth e OTP

No painel de Auth:

1. Habilitar login por e-mail (OTP/link mágico) e desabilitar o que não for usado.
2. Escolher "código" ou "link"; se ambos, testar os dois separadamente.
3. Definir expiração curta e poucas tentativas.
4. Configurar cooldown de reenvio e limite por e-mail/IP.
5. Configurar captcha/Turnstile se houver abuso.
6. Restringir URLs de retorno a origens permitidas (produção e localhost de desenvolvimento).
7. Revisar templates em português; não incluir dados sensíveis.
8. Decidir se cadastro público fica aberto. Se fechado, prever convite/turma.
9. Testar: e-mail novo, e-mail existente, código errado, código expirado, reenvio e logout.

Não usar o remetente padrão em produção. O Auth precisa de SMTP próprio para entrega confiável.

## 6. SMTP externo

1. Escolher provedor com quota compatível com o volume esperado.
2. Verificar o domínio remetente no provedor (SPF, DKIM e DMARC no DNS).
3. Usar um subdomínio de envio, se o provedor recomendar.
4. Configurar host, porta, usuário, senha e remetente **no painel/secret manager**.
5. Enviar teste para uma caixa controlada; conferir spam, cabeçalhos e links.
6. Configurar alerta de quota e de falha de entrega.
7. Documentar bounce/complaint e o que fazer com e-mails inválidos.
8. Revisar textos para não parecer phishing (remetente claro, assunto direto, sem anexos).

Checklist de entregabilidade:

- [ ] SPF publicado e válido;
- [ ] DKIM assinando;
- [ ] DMARC em monitoramento ou quarentena;
- [ ] domínio e remetente alinhados;
- [ ] link de retorno na allowlist;
- [ ] quota e alerta configurados;
- [ ] teste real recebido fora de spam;
- [ ] nenhuma credencial no repositório.

## 7. Edge Functions e segredos

Funções previstas: `submit-run`, `import-local`, `export-data`, `delete-account`.

```bash
supabase functions new submit-run
supabase functions serve submit-run
supabase secrets set SERVICE_ROLE_KEY=<valor-do-cofre>
supabase functions deploy submit-run
```

Regras:

- A função lê a chave administrativa do ambiente; nunca do corpo/query/header do cliente.
- Configurar JWT verification quando a função exigir sessão.
- Aplicar limite de corpo, timeout e rate limit na função e, se possível, no gateway.
- Logs sem e-mail, token ou payload bruto.
- Testar localmente com dados fictícios antes de deploy.
- Não criar `submit-run` que aceite `stars`, `xp`, `money` ou `cost` do cliente.
- Versionar `rulesVersion` e registrar na submissão.

## 8. Configuração do frontend estático

O site publicado é estático. A configuração pública pode conter **apenas**:

- endpoint do projeto (sem credenciais);
- chave pública `anon`/publishable;
- versão de regras/catálogo, se necessário.

Nunca conter:

- `service_role`, JWT secret, senha de SMTP ou connection string;
- token de acesso pessoal da CLI;
- dados de jogadores.

Cuidados:

- A chave pública é visível por qualquer visitante; a segurança vem da RLS, não do segredo.
- Não usar source maps públicos que exponham configuração interna desnecessária.
- GitHub Pages não permite cabeçalhos HTTP arbitrários; CSP pode ser via `<meta>` (com limitações)
  ou por hospedagem/CDN na frente. Testar o que realmente é aplicado.
- Evitar cache agressivo de config; ou versionar o arquivo de config.
- O modo visitante deve continuar funcionando se a config online estiver ausente/quebrada.
- O cliente deve falhar de forma silenciosa e segura quando offline.

## 9. Desenvolvimento local

```bash
supabase start
supabase db reset
supabase functions serve
python -m http.server 8080
```

- `supabase status` mostra endpoints/chaves locais; não copiar para arquivos versionados.
- Criar `.env.local` somente depois de garantir que está ignorado.
- Testar o site via `http://localhost:8080` (módulos ES não funcionam em `file://`).
- Sem projeto externo, o jogo deve rodar 100% no modo visitante.

## 10. Fumaça mínima após configurar (ainda não executada)

Executar e registrar evidência:

1. Site abre sem login e joga offline.
2. Login com e-mail de teste recebe mensagem; caixa recebe OTP/link.
3. Código válido cria sessão; inválido/expirado falha.
4. Recarregar a página mantém a sessão; logout encerra.
5. Usuário A não lê dados de B (REST e interface).
6. Anônimo não lê tabelas privadas nem escreve submissão.
7. Submissão válida grava uma vez; reenvio não duplica.
8. Submissão inválida é rejeitada sem gravar.
9. Ranking não mostra e-mail nem id interno.
10. Projeto pausado/offline mantém o jogo local utilizável.

O roteiro completo está em [qa-plan.md](qa-plan.md).

## 11. Deploy e operação

- Aplicar migrações antes de publicar o frontend que depende delas.
- Publicar frontend e funções de forma compatível (versionar contrato).
- Fazer teste de fumaça em produção com contas de teste, não com dados reais.
- Monitorar erros, custo, OTP e latência na primeira semana.
- Registrar data, commit, versão de regras e responsável.
- Plano de rollback: reverter frontend e manter compatibilidade de schema; nunca apagar dados
  sem backup.

## 12. Limites do plano gratuito (guardrails)

Números mudam; confirmar no painel. Guardrails operacionais:

- projeto pode pausar por inatividade — o site deve continuar jogável offline;
- e-mail é o recurso mais fácil de estourar — limitar reenvio e usar captcha;
- egress cresce com ranking sem paginação/cache;
- Edge Functions têm limite de invocação/tempo — não chamar a cada movimento da bancada;
- sem PITR/backup automático no gratuito — exportar periodicamente;
- sem SLA — não usar para evento crítico ao vivo;
- se o custo crescer, primeiro medir OTP, ranking e tamanho de payload.

## 13. Rotação, pausa e remoção

- Rotacionar `service role` e senha de SMTP se houver suspeita ou saída de pessoa com acesso.
- Revogar tokens da CLI e sessões administrativas ao trocar responsável.
- Se o projeto for pausado: avisar na interface, manter modo visitante, não perder saves locais.
- Se o projeto for encerrado: exportar dados, comunicar jogadores e apagar dados conforme a
  política; manter somente o que a lei exigir.

## 14. Troubleshooting

| Sintoma | Causa provável | Ação |
|---|---|---|
| E-mail não chega | SMTP não configurado, domínio sem SPF/DKIM, quota | Revisar painel, DNS, spam e logs do provedor |
| Login funciona e dados não | RLS/policy ausente ou sessão não enviada | Testar REST com A/B/anon, revisar policy |
| 401/403 em função | JWT ausente/expirado ou verificação mal configurada | Conferir header e configuração da função |
| Submissão duplicada soma | Falta restrição de idempotência | Criar índice único e tratar conflito |
| Ranking vazio | View sem grant ou filtro | Revisar grants/RLS da view |
| Projeto pausa | Inatividade do plano gratuito | Reativar no painel e avisar na interface |
| Site quebra offline | Cliente online bloqueando o init | Inicializar online só após opt-in e isolar erros |

## 15. Evidência de configuração (preencher sem segredos)

- Data:
- Responsável:
- `project-ref` (não é segredo, mas evitar publicar):
- Região:
- Commit do frontend:
- Versão de regras/catálogo:
- SMTP: provedor e domínio (sem credenciais):
- Migrações aplicadas (lista):
- Funções publicadas (lista):
- Resultado do QA (link/arquivo):
- Pendências conhecidas:

> Repetindo: **nada acima foi executado**. Este runbook não autoriza declarar o online pronto; a
> autorização vem das evidências do [qa-plan.md](qa-plan.md).
