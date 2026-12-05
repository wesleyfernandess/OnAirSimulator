# Arquitetura online (Supabase): documentação e plano

> **Status verificado em 2026-12-05:** a fundação local está implementada neste repositório:
> `supabase/` com migrations/RLS/Edge Functions esqueleto, `src/services/` (auth, progresso,
> storage, sync, rankings), UI de conta/rankings com fallback visitante e esta documentação.
> **Nenhum projeto Supabase foi criado** (nem local nem hospedado). OTP público, SMTP,
> sincronização real entre dois navegadores e ranking validado no servidor **não estão comprovados**.
>
> Regra do projeto: só é permitido declarar **login público**, **envio real de e-mail**,
> **sincronização entre dispositivos** ou **ranking seguro** depois de configurar um projeto
> externo e executar o [plano de QA](qa-plan.md) com evidências. Documentação e testes estáticos
> não são prova de funcionamento online.

## 1. O que existe hoje (implementado e verificável)

O jogo é um site estático, sem framework e sem build:

- `index.html` + módulos ES em `src/` são publicados no GitHub Pages.
- O motor de sinal, as fases, o catálogo e a avaliação rodam **no navegador**.
- O progresso é salvo apenas em `localStorage`; não há conta, rede ou servidor.
- O modo visitante é o único modo existente: abrir o site e jogar, sem cadastro.
- Carreira, bancadas e demais saves são **dados locais e editáveis pelo jogador**. Servem para
  treino e continuidade no mesmo navegador; não são placar competitivo nem verdade do servidor.

### Chaves atuais do `localStorage`

| Chave | Conteúdo | Observação |
|---|---|---|
| `onair-carreira-v1` | `version`, `xp`, `money`, `cards`, `phases` (melhores estrelas, melhor lucro e nº de partidas por fase) | Carreira local; pode ser editada pelo jogador |
| `onair-fase-atual` | id da fase aberta por último | Só restaura a fase se ela estiver liberada |
| `onair-bancada-<id>` | `state` (equipamentos, cabos, erros), `seen`, `difficulty` | Uma bancada por fase da campanha |
| `onair-academia-bancada-<id>` | `state` da bancada do exercício | Separada da campanha |
| `onair-academia-v1` | progresso dos exercícios da Academia | Separado da carreira |
| `onair-sandbox-bancada-v1` | bancada do modo Sandbox | Não avalia carreira |
| `onair-sos-v1` | progresso dos chamados SOS | Separado da carreira |
| `onair-layout-v1` | preferências de layout (catálogo/lateral) | Preferência de interface |
| `regie-montagem-v1` | save antigo da v0.1 | Migrado para `onair-bancada-f1-forum` e removido |

O acesso ao armazenamento é tolerante a falha (`try/catch`): navegador com storage bloqueado
continua jogável, mas sem persistência.

### Fundação online local (implementada, não hospedada)

- `supabase/migrations/0001_initial.sql`, `0002_rls.sql` e `0003_player_progress.sql`.
- `supabase/functions/start-run/` e `submit-run/` (esqueletos).
- `src/services/client.js`, `auth.js`, `progress.js`, `storage.js`, `sync.js`, `rankings.js`.
- `src/config/supabase.js` vazio por padrão; nenhuma credencial versionada.
- `src/ui/online.js`: conta, aviso de visitante, rankings e status de sincronização.
- `tests/supabase.test.mjs`, `tests/services.test.mjs` e `tests/e2e/qa_online.py`.

O modo visitante continua sendo o padrão. A UI não faz chamadas de rede sem configuração e não
simula login. O código é uma fundação para o projeto hospedado, não a prova de que ele funciona.

## 2. Arquitetura-alvo (projetado, não implementado)

O online deve ser **aditivo e opcional**. O jogo local continua funcionando sem rede; a conta
apenas acrescenta continuidade e ranking.

```
Navegador (GitHub Pages, site estático)
  index.html + src/ (jogo local, sempre disponível)
  └─ cliente online (A IMPLEMENTAR)
        │ HTTPS
        ▼
  Supabase (projeto externo, A CRIAR)
    ├─ Auth: login por e-mail (OTP/magic link)
    ├─ Postgres: perfis, carreira, bancadas, submissões, ranking
    └─ Edge Functions: validação de partida, migração, exclusão/exportação
```

Princípios:

1. **Modo visitante primeiro.** Nenhuma chamada de rede é feita até o jogador escolher entrar.
2. **Frontend estático.** Sem servidor próprio; a única chave no bundle é a chave pública
   (`anon`/publishable), que não concede acesso além do permitido por RLS.
3. **Service role nunca no navegador.** A chave administrativa existe apenas como segredo das
   Edge Functions.
4. **Servidor é a autoridade.** XP, dinheiro, estrelas, custo e ranking são recalculados no
   servidor; o cliente envia a montagem e a identidade, nunca o resultado final.
5. **Migração explícita.** Nenhum save local sobe sozinho. O jogador vê o que será enviado e
   escolhe importar, mesclar ou continuar local.
6. **Falha do online não quebra o jogo.** Sem rede, o modo local continua; a fila de envio
   (quando existir) não pode bloquear a jogabilidade.

### Componentes propostos

| Componente | Papel | Estado |
|---|---|---|
| Auth (e-mail OTP) | Identificar o jogador sem senha | Cliente e telas implementados; OTP público não validado |
| Tabela de perfis | Apelido público e preferências | Migration/RLS implementadas localmente |
| Carreira canônica | Melhores resultados por fase, derivados de submissões aceitas | Schema e serviço de sync implementados; validação server-side pendente |
| Bancadas sincronizadas | Cópia opcional da montagem por fase/dispositivo | Serviço de sync + revisão otimista implementados; hosted não testado |
| Submissões | Registro imutável de partidas validadas e idempotentes | Esqueleto de `submit-run`; motor server-side ainda precisa ser embarcado |
| Ranking | Visão pública sanitizada, sem e-mail | View pública e consulta implementadas; dados reais pendentes |
| Edge Functions | `start-run`, `submit-run` e operações futuras | Esqueletos criados; deploy e validação externa pendentes |

## 3. Modos de uso

| Modo | Rede | Conta | Persistência | Ranking |
|---|---|---|---|---|
| Visitante (atual) | Nenhuma | Não | `localStorage` do navegador | Não participa |
| Conta + online (futuro) | Sim | OTP por e-mail | Servidor + espelho local | Só com submissão validada |
| Conta + offline (futuro) | Não | Sim, sessão em cache | Local; fila para enviar depois | Só depois de sincronizar |

O modo visitante **não** deve ser transformado em usuário anônimo do Supabase: ele continua sem
rede e sem coleta. "Entrar" é uma ação explícita, com aviso de privacidade.

## 4. Fluxo de OTP (projetado)

1. O jogador escolhe "Entrar" e informa o e-mail.
2. O cliente chama o Auth do Supabase para enviar um código de uso único ou link mágico.
3. O provedor de e-mail (SMTP externo) entrega a mensagem.
4. O jogador digita o código ou abre o link no mesmo navegador/dispositivo.
5. O Auth cria a sessão; o cliente carrega o perfil e pergunta, de forma explícita, o que fazer
   com o save local.
6. O jogador pode sair a qualquer momento; o save local permanece.

Regras de segurança do fluxo:

- Resposta genérica para "código enviado", exista ou não a conta (evita enumeração de e-mails).
- Limite por e-mail e por IP, cooldown entre reenvios, expiração curta e tentativas limitadas.
- Captcha/Turnstile quando houver abuso; monitorar custo de e-mail.
- Links de retorno apenas para origens permitidas (allowlist), nunca redirecionamento aberto.
- Nenhum dado sensível no assunto/corpo do e-mail.
- Templates em português, com remetente e domínio verificados.
- O e-mail **não** aparece em ranking, perfis públicos ou mensagens de erro.

Detalhes de configuração e SMTP: [local-setup.md](local-setup.md).

## 5. Migração explícita do save local

A migração é uma escolha do jogador, não um efeito colateral do login. O fluxo proposto:

1. Ler as chaves locais e normalizar com validação (descartar lixo, limitar tamanho).
2. Mostrar um resumo: fases concluídas, XP/dinheiro locais, bancadas encontradas.
3. Oferecer três opções:
   - **Importar:** envia o save local como uma submissão de migração e adota o estado canônico do
     servidor.
   - **Mesclar:** mantém o melhor de cada fase; mostra conflitos antes de confirmar.
   - **Manter só local:** não envia nada; a conta fica vazia.
4. Fazer backup local antes de sobrescrever qualquer chave.
5. Enviar com chave de idempotência; repetir a importação não duplica XP nem partidas.
6. Exibir o resultado do servidor e só então atualizar o espelho local.

Nunca:

- subir dados sem confirmação;
- apagar o save local por ter feito login;
- confiar em XP/dinheiro enviados pelo cliente;
- importar "silenciosamente" bancadas de outro dispositivo.

Migrações de **schema** do banco são outro assunto: devem ser versionadas e aplicadas por CLI,
nunca editadas à mão no painel. Ver [local-setup.md](local-setup.md).

## 6. Sincronização e conflitos

O estado canônico deve ser derivado de submissões validadas, não de campos livres que o cliente
possa sobrescrever.

| Dado | Política proposta | Conflito |
|---|---|---|
| Melhor estrela por fase | Maior valor entre servidor e importação válida | Vence o maior resultado verificável |
| Melhor lucro por fase | Maior lucro entre partidas no ar | Vence o maior resultado verificável |
| XP/nível/dinheiro | Calculados no servidor a partir dos melhores resultados | Cliente nunca envia total |
| Nº de partidas | Incrementado só em submissão aceita e idempotente | Reenvio não soma de novo |
| Bancada por fase | Cópia de conveniência, com `revision` e `updated_at` do servidor | Escolha explícita do jogador; nunca fusão automática de cabos |
| Apelido | Alteração validada e limitada | Última alteração válida, com histórico mínimo |

Regras:

- Fila offline com `client_submission_id` (UUID gerado no cliente). O servidor tem restrição de
  unicidade por jogador + id; reenvio devolve o resultado já gravado.
- Relógio do dispositivo não é confiável; ordenação usa timestamp do servidor.
- Sincronização de bancada não pode apagar uma montagem mais nova sem aviso.
- Conflito de bancada: mostrar "manter deste dispositivo", "usar do servidor" ou "guardar cópia".
- Sair da conta não apaga automaticamente o espelho local; a escolha é explícita.

## 7. Ranking validado no servidor

O ranking é a parte mais sensível. **Não existe ranking hoje** e ele não pode ser declarado
seguro apenas porque o frontend esconde botões.

Fluxo obrigatório:

1. Autenticar a sessão e aplicar limite de taxa.
2. Validar o envelope: tamanho máximo, tipos, limites de arrays e campos desconhecidos.
3. Confirmar que a fase existe, está ativa e pertence à versão de catálogo/regras informada.
4. Reconstruir a partida: ids de equipamentos válidos, cabos `saída → entrada` do mesmo tipo,
   uma ligação por porta, sem auto-ligação, sem duplicatas.
5. Recalcular equipamentos ativos, caminho até a internet, requisitos da fase, custo e verba com
   uma cópia server-side do motor e dos dados.
6. Gravar a submissão de forma atômica e idempotente; atualizar os melhores resultados.
7. Publicar no ranking apenas campos derivados e sanitizados.

| Dado vindo do cliente | Confiança | Motivo |
|---|---|---|
| Montagem (equipamentos/cabos) | Entrada não confiável, mas validável | O servidor reconstrói e avalia |
| `stars`, `xp`, `money`, `level` | **Nunca confiar** | Recalcular ou ignorar |
| Custo, verba, lucro | **Nunca confiar** | Derivar do catálogo do servidor |
| `mistakes` | **Não verificável** | Ver limitação abaixo |
| `client_submission_id` | Usado só para idempotência | Não concede benefício |
| Timestamp | Ignorar | Usar hora do servidor |

**Limitação importante:** o número de erros de conexão é declarado pelo cliente. Sem um log de
operações reproduzível, a 3ª estrela (que exige zero erros) não é verificável no servidor. Até
que exista esse log, o ranking online deve pontuar apenas o que é verificável — por exemplo, custo
entre montagens válidas no ar — e não aceitar "3 estrelas" declaradas. Isso precisa ser decidido
antes de qualquer ranking público.

Proteções adicionais:

- uma submissão aceita por `(jogador, fase, client_submission_id)`;
- limite de submissões por minuto/hora e por conta;
- limite de equipamentos/cabos e de bytes no corpo;
- versão de regras/catálogo gravada na submissão para auditoria;
- teste de paridade entre o motor do repositório e a cópia usada na Edge Function;
- ranking com paginação e cache para não consumir egress à toa;
- apelido opcional, com moderação e sem dados pessoais.

## 8. Segurança e privacidade (resumo)

O modelo completo, com STRIDE e RLS, está em [security.md](security.md). Invariantes mínimos:

- RLS habilitado em todas as tabelas expostas; negação por padrão.
- Escritas que afetam placar passam por Edge Function/RPC validada, não por `UPDATE` direto.
- Chave `service_role` só em segredo de servidor; nunca em HTML, JS, repositório ou log.
- Visões públicas sem e-mail, id interno, token ou metadados de sessão.
- Nomes/apelidos e conteúdo futuro de cenários tratados como texto não confiável (escape/CSP).
- Coleta mínima: e-mail e apelido; sem telefone, documento ou localização.
- Exportação e exclusão de conta previstas antes do lançamento.
- Visitante não é rastreado; login é opt-in com aviso de privacidade.

## 9. Limites do plano gratuito e e-mail

O plano gratuito do Supabase e os provedores de SMTP mudam com frequência. **Não trate números
como contrato:** confirme no painel na data da contratação. As restrições operacionais que
importam para o projeto:

- projeto gratuito pode ser **pausado por inatividade** (o online sai do ar; o jogo local continua);
- cotas de banco, armazenamento, tráfego e invocações de Edge Function são finitas;
- Auth tem limite de usuários ativos mensais e de envio de e-mails;
- o SMTP embutido do Supabase serve para teste, tem limite baixo e não é adequado para produção;
- sem backup/PITR no plano gratuito: exportar dados é responsabilidade do projeto;
- sem SLA; latência e cold start podem variar;
- o custo cresce com e-mail, egress do ranking, tamanho das bancadas e frequência de submissões.

Mitigações de custo: enviar só ao testar a transmissão, comprimir/limitar bancadas, cachear
ranking, paginar, usar captcha em OTP e manter o modo visitante totalmente offline.

## 10. O que NÃO está implementado ou validado

- Projeto Supabase hospedado, região, banco aplicado e seeds reais.
- SMTP externo, templates, verificação de domínio, SPF/DKIM/DMARC e envio público de OTP.
- Deploy das Edge Functions e bundle do motor oficial no servidor.
- Validação server-side de partidas, idempotência real e ranking com dados reais.
- Migração local → conta testada contra um backend real; a UI e o serviço existem, mas o fluxo
  completo ainda depende de projeto configurado.
- Sincronização entre dois navegadores, resolução de conflito em produção e fila offline real.
- Exportação/exclusão de conta e política de privacidade publicada.
- Testes reais com dois usuários, RLS, abuso, replay e payload excessivo.
- Modo professor/turmas e qualquer recurso multi-institucional.
- Nada disso pode ser declarado "pronto" apenas porque o código local existe.

## 11. Critérios para declarar o online pronto

Só marque como "online" quando **todos** forem verdadeiros e houver evidência anexada:

- [ ] projeto externo criado e migrações aplicadas por CLI;
- [ ] Auth por e-mail funcionando com SMTP externo e domínio verificado;
- [ ] login, logout, sessão expirada e reenvio de OTP testados;
- [ ] migração local explícita, idempotente e reversível testada;
- [ ] RLS testada com usuário A, usuário B e anônimo;
- [ ] submissão inválida rejeitada e submissão duplicada não pontua duas vezes;
- [ ] ranking sem e-mail nem id interno, validado no servidor;
- [ ] modo visitante sem rede e sem regressão;
- [ ] limites de payload, taxa e OTP testados;
- [ ] exportação/exclusão e aviso de privacidade publicados;
- [ ] custos do plano gratuito e comportamento de pausa documentados;
- [ ] evidências do [qa-plan.md](qa-plan.md) revisadas por outra pessoa.

## 12. Mapa da documentação

- [security.md](security.md): threat model STRIDE, RLS, Edge Functions, segredos e LGPD.
- [local-setup.md](local-setup.md): runbook de configuração externa, SMTP, migrações e deploy.
- [qa-plan.md](qa-plan.md): plano de QA com dois usuários/navegadores, RLS, abuso e offline.
- `tests/e2e/qa_online_docs.py`: verificação estática destes documentos (não usa Supabase).

## 13. Decisões pendentes (do responsável pelo projeto)

1. Região do projeto e subprocessadores aceitos (LGPD/transferência internacional).
2. Provedor de SMTP, domínio remetente e orçamento de e-mail.
3. OTP por código, link mágico ou ambos.
4. Apelido obrigatório ou opcional; política de nomes reservados.
5. Ranking por custo, por estrelas verificáveis ou outro critério.
6. Retenção de conta inativa e o que fazer com dados de menores/students.
7. Quem aprova exclusões, incidentes e mudanças de policy.
8. Texto final da política de privacidade e canal de contato (não inventar contato).
