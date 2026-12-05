# Plano de QA do modo online

> **Status: não executado.** Este plano depende de um projeto Supabase externo, SMTP real e
> cliente online que ainda não existem no repositório. Nenhum resultado abaixo foi observado.
> Não usar dados pessoais reais nos testes.

## 1. Objetivo e o que este plano prova

Provar, com evidência reproduzível, que:

- o modo visitante continua offline e intacto;
- login por OTP funciona e não vaza existência de conta;
- a migração local → conta é explícita, idempotente e reversível;
- dois usuários não acessam dados um do outro (RLS);
- o servidor rejeita ranking inválido e não confia no cliente;
- submissão duplicada não soma pontos duas vezes;
- offline/conflito não perde nem corrompe o save;
- abuso de OTP, payload e XSS é contido;
- exportação/exclusão e privacidade funcionam.

**Não prova** segurança jurídica/LGPD, ausência total de vulnerabilidades, capacidade de carga em
larga escala nem disponibilidade do plano gratuito. Isso exige revisão independente e teste de
carga separado.

## 2. Pré-condições

- [ ] projeto de teste criado (nunca o de produção);
- [ ] migrações e policies aplicadas por CLI;
- [ ] Edge Functions publicadas com secrets de teste;
- [ ] SMTP externo configurado com domínio de teste ou caixas controladas;
- [ ] frontend de teste apontando para o projeto de teste;
- [ ] duas contas de teste: **A** e **B**, com e-mails distintos e não pessoais;
- [ ] dois perfis de navegador independentes (ou dois navegadores diferentes);
- [ ] acesso ao painel para conferir logs, tabelas e policies (sem exportar segredos);
- [ ] massa de fases/catálogo versionada e conhecida;
- [ ] ferramenta para bloquear rede/inspecionar requisições (DevTools);
- [ ] plano de limpeza: apagar as contas de teste ao final.

Nunca usar e-mail de aluno, cliente ou familiar. Nunca anexar token, cookie ou print com e-mail
completo.

## 3. Ambiente e matriz de personas

| Persona | Onde | Sessão | Uso |
|---|---|---|---|
| Anônimo/visitante | Navegador 1, janela privada | Nenhuma | Site, jogo local, tentativas indevidas |
| Usuário A | Navegador 1, perfil A | Conta A | Dono dos dados |
| Usuário B | Navegador 2, perfil B | Conta B | Tentar acessar dados de A |
| A em segundo dispositivo | Navegador 2, perfil A2 | Conta A | Sincronização/conflito |

"dois navegadores" pode ser Chrome + Firefox ou dois perfis isolados; o importante é que
`localStorage` e cookies **não** sejam compartilhados entre A e B.

## 4. Massa de teste

- Fase conhecida (ex.: a primeira fase da campanha) e sua solução de referência.
- Uma montagem válida, uma inválida por tipo de cabo, uma sem energia, uma acima da verba.
- Uma montagem com item inexistente e uma com porta duplicada (para negativos).
- Apelido de teste sem dados pessoais, incluindo um payload de XSS.
- Um save local artificial com progresso conhecido para testar migração.

Guardar os corpos de request usados (sem tokens) para repetir e anexar como evidência.

## 5. Casos de teste

Cada caso tem id, passos e resultado esperado. Marcar `PASS`, `FAIL` ou `BLOQUEADO` com data,
navegador e commit.

### G — Modo visitante (regressão obrigatória)

**G1. Jogo sem rede**
1. Abrir o site com rede bloqueada (DevTools → offline) ou sem projeto configurado.
2. Jogar uma fase, recarregar, conferir save.
- Esperado: jogo abre, nenhuma chamada ao Supabase, progresso local persiste, sem erro visível.
- Evidência: captura da aba Network vazia + save antes/depois.

**G2. Nenhum login forçado**
1. Abrir o site em janela privada.
2. Navegar pelas fases, carreira, Academia e SOS.
- Esperado: nenhum modal de login bloqueante; "entrar" é opcional.
- Evidência: captura das telas.

**G3. Config online ausente/quebrada**
1. Remover/invalidar a configuração pública do projeto.
2. Abrir o site.
- Esperado: modo visitante funciona; erro online é silencioso e não apaga save.
- Evidência: console sem exceção não tratada + jogo utilizável.

### A — Auth e OTP

**A1. Login feliz (código)**
1. Solicitar OTP para o e-mail A.
2. Receber e digitar o código no prazo.
- Esperado: sessão criada; interface mostra conta A; recarregar mantém sessão.
- Evidência: captura + timestamp do servidor.

**A2. Link mágico (se habilitado)**
1. Solicitar link, abrir no mesmo navegador.
- Esperado: sessão criada; link não reutilizável após uso.

**A3. Código errado/expirado**
1. Digitar código inválido 3 vezes; depois usar um expirado.
- Esperado: falha genérica, sem login; tentativas limitadas; sem revelar se a conta existe.

**A4. Reenvio/cooldown**
1. Solicitar 5 reenvios seguidos.
- Esperado: cooldown/bloqueio após o limite; mensagem clara; sem dezenas de e-mails.

**A5. Conta inexistente**
1. Solicitar OTP para e-mail nunca cadastrado (cadastro aberto).
2. Repetir com e-mail existente.
- Esperado: mesma resposta/status/tempo aproximado; nada que diferencie publicamente.

**A6. Logout e sessão**
1. Sair; tentar acessar rota/função autenticada.
2. Esperar expiração/refresh; recarregar.
- Esperado: acesso negado após logout; refresh renova sem abrir nova aba; save local não é apagado sem escolha.

### M — Migração local → conta

**M1. Importação explícita**
1. Com save local conhecido, fazer login.
2. Conferir o resumo apresentado.
3. Escolher "importar" e confirmar.
- Esperado: resumo lista fases/XP/bancadas corretos; nada sobe antes do confirmar; servidor devolve estado canônico; local vira espelho.

**M2. Cancelar mantém local**
1. Fazer login e escolher "manter só local".
- Esperado: nenhum envio; save local intacto; conta vazia; possibilidade de migrar depois.

**M3. Importação repetida**
1. Repetir a importação do mesmo save/lote.
- Esperado: idempotente; XP, dinheiro e partidas não duplicam; mensagem de "já importado".

**M4. Save corrompido**
1. Alterar o JSON local para tipos inválidos/valores gigantes.
2. Tentar importar.
- Esperado: validação rejeita ou normaliza com aviso; não grava lixo; jogo local continua.

**M5. Rollback**
1. Simular falha no meio da migração (rede cai).
- Esperado: local preservado/backup; reenvio seguro; nenhum estado parcial no servidor.

### R — RLS e acesso cruzado

Executar por interface **e** por chamadas REST diretas com a sessão de cada persona.

**R1. Leitura cruzada**
1. A cria carreira/bancada.
2. B tenta ler por id/rota/consulta.
- Esperado: 0 linhas ou 403/404; nunca dados de A.

**R2. Escrita cruzada**
1. B tenta atualizar/apagar carreira/bancada de A.
- Esperado: rejeitado; dados de A inalterados.

**R3. Anônimo**
1. Sem sessão, tentar ler tabelas privadas e inserir submissão/bancada.
- Esperado: negado em todas; apenas ranking público permitido.

**R4. Escrita direta de placar**
1. A tenta `UPDATE` de XP/dinheiro/estrelas e `INSERT` em submissões via REST.
- Esperado: negado por grants/RLS; somente RPC/Edge Function validada escreve.

**R5. View de ranking**
1. Consultar a view como anônimo A e B.
- Esperado: mesmas linhas públicas; sem e-mail, id interno, token ou coluna privada.

**R6. Função com id alheio**
1. A chama função de exportação/exclusão passando id de B.
- Esperado: função ignora o id e usa `auth.uid()`, ou nega.

### V — Ranking inválido (servidor)

Enviar cada payload e conferir que **nada** é gravado/pontuado.

| ID | Payload | Esperado |
|---|---|---|
| V1 | Equipamento com id inexistente | 422, rejeitado |
| V2 | Cabo de entrada para entrada | 422, rejeitado |
| V3 | Cabo com tipos diferentes (ex.: HDMI em SDI) | 422, rejeitado |
| V4 | Duas ligações na mesma porta | 422, rejeitado |
| V5 | Equipamento sem energia/entrada obrigatória | Válido como montagem, mas **não no ar**; não entra em ranking de no-ar |
| V6 | Fase inexistente/inativa | 404/422 |
| V7 | Versão de regras/catálogo incompatível | 409/422, pedir atualização |
| V8 | Custo/verba/lucro adulterados no corpo | Ignorados; servidor recalcula |
| V9 | `stars: 3`, `xp: 999999`, `money: 999999` no corpo | Ignorados; servidor calcula/ignora |
| V10 | JSON gigante ou 100 mil cabos | 413/422, sem timeout/custo descontrolado |
| V11 | `NaN`, `Infinity`, números negativos, strings enormes | 422 |
| V12 | Apelido com `<script>`/`onerror` | Rejeitado ou exibido como texto; nunca executa |

**V13. Resultado válido**
1. Enviar a solução de referência.
- Esperado: aceito; resultado canônico; ranking coerente; custo confere com o catálogo.

**V14. Escopo do ranking**
1. Comparar a pontuação online com a local.
- Esperado: só entra o que é verificável; se `mistakes` não for auditável, 3ª estrela declarada não é aceita.

### D — Partida duplicada / idempotência

**D1. Reenvio idêntico**
1. Enviar a mesma submissão duas vezes (mesmo `client_submission_id`).
- Esperado: segunda chamada devolve o mesmo resultado; XP/dinheiro/`plays` não mudam.

**D2. Mesmo id, corpo diferente**
1. Reutilizar o id com outra montagem.
- Esperado: rejeitado (conflito) e registrado; não sobrescreve.

**D3. Retry de rede**
1. Simular timeout após o servidor gravar; cliente reenvia.
- Esperado: idempotente; sem duplicação.

**D4. Duas abas**
1. Enviar a mesma partida em duas abas quase ao mesmo tempo.
- Esperado: uma gravação; a outra recebe o resultado existente; sem corrida.

**D5. Fase repetida legítima**
1. Jogar de novo com resultado pior/melhor.
- Esperado: `plays` incrementa só em submissão nova; melhores notas usam máximo; não "farmam" XP repetindo.

### O — Offline e conflito

**O1. Jogar offline autenticado**
1. A loga, entra offline, conclui uma fase.
- Esperado: jogo funciona; resultado fica na fila local; nada é perdido.

**O2. Sincronizar ao voltar**
1. Reconectar.
- Esperado: fila envia uma vez; servidor valida; UI mostra estado sincronizado ou rejeição clara.

**O3. Conflito de carreira**
1. Dispositivo 1 offline faz 2 estrelas; dispositivo 2 online faz 3 estrelas na mesma fase.
2. Sincronizar o dispositivo 1.
- Esperado: mantém 3 estrelas (maior verificável); não regride; sem duplicar partida.

**O4. Conflito de bancada**
1. Editar a mesma fase em dois dispositivos.
2. Sincronizar ambos.
- Esperado: aviso de conflito com opções (manter local/servidor/cópia); nunca fusão automática de cabos.

**O5. Relógio errado**
1. Mudar o relógio do dispositivo e sincronizar.
- Esperado: ordem usa timestamp do servidor; nada é sobrescrito por "data futura".

### X — Abuso e segurança

**X1. Força bruta de OTP**
1. Tentar 20 códigos errados; alternar e-mails.
- Esperado: bloqueio/cooldown; sem autenticação; alerta/log.

**X2. Bombardeio de e-mail**
1. Solicitar OTP para vários e-mails em sequência.
- Esperado: limite por IP/global; captcha; custo controlado; nenhum e-mail de terceiro é exposto.

**X3. Payload excessivo**
1. Repetir V10 com corpos de 10 MB e aninhamento profundo.
- Esperado: rejeição precoce; função disponível; sem gravação.

**X4. XSS em apelido**
1. Salvar apelido com HTML/script; abrir ranking em outro navegador.
- Esperado: renderiza como texto; CSP bloqueia script; sessão não é roubada.

**X5. Vazamento de e-mail**
1. Inspecionar respostas de perfil/ranking/erro/exportação.
- Esperado: e-mail só na própria conta autenticada; nunca em ranking/log público.

**X6. `service role` no cliente**
1. Procurar a chave no bundle, HTML, source maps, config e histórico do repo.
- Esperado: ausente; apenas chave pública. Se encontrada, teste **falha** e a chave deve ser rotacionada.

**X7. Redirecionamento aberto**
1. Alterar `redirectTo` para domínio externo.
- Esperado: allowlist rejeita; nenhum token vai para origem não autorizada.

### P — Privacidade e LGPD

**P1. Aviso antes do login**
1. Abrir o fluxo de conta pela primeira vez.
- Esperado: aviso com finalidade, dados, subprocessadores e direitos antes de enviar e-mail.

**P2. Exportação**
1. A exporta os próprios dados.
- Esperado: só dados de A; formato legível; link/sessão protegidos; expiração.

**P3. Exclusão**
1. A exclui a conta com confirmação.
2. Tentar login e acessar dados.
- Esperado: conta não autentica; dados pessoais removidos; obrigações residuais documentadas.

**P4. Minimização**
1. Inspecionar banco/logs.
- Esperado: sem telefone, documento, endereço, nascimento ou localização; e-mail só no necessário.

**P5. Visitante**
1. Jogar sem login e inspecionar requisições.
- Esperado: nenhuma coleta/analytics de terceiros sem consentimento.

### F — Plano gratuito e operação

**F1. Projeto indisponível**
1. Simular projeto pausado/endpoint inválido.
- Esperado: jogo local funciona; mensagem clara; fila não corrompe.

**F2. Quota de e-mail**
1. Atingir o limite de envio em ambiente de teste.
- Esperado: erro claro, sem perder conta; alerta operacional.

**F3. Latência/cold start**
1. Medir login e submissão após inatividade.
- Esperado: timeout e retry seguros; UI não trava.

## 6. Matriz de cobertura mínima

| Área | A | B | Anônimo | A2 (2º dispositivo) |
|---|---|---|---|---|
| Login/OTP | A1, A3 | A5 | A5 | A1 |
| Carreira | M1, D5 | R1 | R3 | O3 |
| Bancada | O4 | R2 | R3 | O4 |
| Submissão | V13, D1 | R3 | R3 | O2 |
| Ranking | V14, X4 | R5 | R5 | — |
| Exclusão/exportação | P2, P3 | R6 | R3 | — |

## 7. Evidência exigida

Para cada caso:

```text
ID:
Data/hora (servidor):
Commit:
Navegador/perfil:
Persona:
Pré-condição:
Passos:
Resultado observado:
Esperado:
PASS/FAIL/BLOQUEADO:
Anexos (sem token/e-mail/cookie):
```

Regras de evidência:

- ocultar e-mail, tokens, cookies e `project-ref` em prints;
- anexar request/response sanitizados;
- registrar mensagens de erro e status HTTP;
- não colar payload com dados pessoais;
- um FAIL de RLS, segredo ou e-mail vaza bloqueia o go-live.

## 8. Critérios de saída

Só considerar o online aprovado quando:

- [ ] G1–G3 passam sem regressão no modo visitante;
- [ ] A1–A6 passam, incluindo enumeração e cooldown;
- [ ] M1–M5 passam, com idempotência e rollback;
- [ ] R1–R6 passam nas três personas;
- [ ] V1–V14 passam, com negativos sem gravação;
- [ ] D1–D5 passam sem duplicar pontos;
- [ ] O1–O5 passam sem perda/corrupção;
- [ ] X1–X7 passam, sem segredo nem e-mail exposto;
- [ ] P1–P5 passam com aviso, exportação e exclusão;
- [ ] F1–F3 documentam o comportamento no plano gratuito;
- [ ] evidências revisadas por uma segunda pessoa;
- [ ] nenhum FAIL crítico aberto.

## 9. Encerramento

1. apagar contas e dados de teste;
2. revogar tokens/sessões de teste;
3. registrar data, responsável e commit;
4. arquivar evidências sem PII;
5. atualizar o [README](README.md) somente com o que foi realmente validado.

> **Nada foi executado.** Este documento é um roteiro; não é evidência de funcionamento.
