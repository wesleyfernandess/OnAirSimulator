# Checkpoint de retomada — entrega modular

Data: 06/12/2026. Última unidade concluída: #47 (Rastreador de Sinal). Nenhuma análise nova foi iniciada nesta sessão; o trabalho foi interrompido por limite real de execução antes de publicar a próxima unidade.

## Estado publicado

- PRs abertos: #30 (índice), #33 (replay), #39–#47.
- Base de todos: `main@8523b0b`. Nenhum merge, deploy ou push direto na main.
- PR #30 contém o índice e a revisão geral.
- Laboratório 3D: `eddy/lab-3d-v2` (atual `f3a29a6`) e tag `preservacao-laboratorio-3d-cc6ffe5`.

## Próxima unidade (executável localmente)

**U07 — Sandbox / Modo Livre** (matriz `pr-split-matrix.json`).

Arquivos de origem no laboratório:
- `src/data/sandbox.js` — estado puro, `freshSandboxState`, `evaluateSandbox`, `SANDBOX`.
- `src/ui/sandbox.js` — modal de entrada/saída.

Adaptação necessária à main:
1. Adicionar as ~15 chaves pt/en/es de `sandbox.*` ao `src/i18n/strings.js` oficial e converter os textos visíveis para `t()`.
2. Adicionar o modal `#sandbox` em `index.html` e um único ponto de acesso ao modo livre (fora do catálogo).
3. Em `app.js`, manter flag `sandboxMode`, trocar `evaluate(CATALOG,S,P)` por `evaluateSandbox(CATALOG,S)` quando ativo, e usar chave de bancada separada para não sobrescrever a campanha.
4. Garantir que nenhuma recompensa de carreira seja gravada no modo sandbox.
5. Testes: `npm test` na árvore materializada + QA funcional de entrada/saída e diagnóstico.
6. Publicar branch temática `eddy/pr-sandbox` via Git plumbing, com SHA testado = publicado.

Dependências: nenhuma das já publicadas é obrigatória; #40 (saves) é compatível e recomendável, mas não bloqueante.

## Bloqueios externos reais

Aprovação/merge do Wesley, credenciais Supabase hospedadas, playtest humano, licenciamento de assets e hardware/vMix/OBS. Nada disso impediu a próxima unidade local.

## Servidores temporários

Todos os servidores HTTP usados nos QAs encerraram por timeout (61952–61958); não há processo residual conhecido. Verificar portas antes de retomar QA.

## Atualização 07/12

PR #50 publicado (encaixes físicos de acessórios), SHA `5b95930`, 165/165 Node e 5/5 QA, servidor 61965 encerrado. Funciona isoladamente; `merge-tree` ainda aponta conflito em `app.js` se integrado depois de #45 — recomendado integrar #50 antes de #45 ou rebasear. Comentário deixado no PR. Próximas frentes do Wesley: guias magnéticas, organização/distribuição e agrupamento recolhível.

## Retomada 07/12 — bancada profissional

PRs #51 (guias magnéticas), #52 (barra contextual/organização) e #53 (grupos recolhíveis) publicados e validados em suas árvores exatas. Incompatibilidade #45/#50 resolvida com commits não destrutivos: `b5f09ab` (#50), `043f59a` (#43), `27d0013` (#51), `9bb3b03` (#52), `27baaaf` (#53). Árvore combinada `4f5ff6b`: 194/194 Node e 55/55 QA. PR #30 atualizado como índice. Nenhum merge, force push, deploy ou alteração na main/laboratório 3D.

Próximas unidades: Academia, SOS, Tutorial A1–A8, slides/quizzes, validação/XSS, catálogo/fases, motor, planejamento, produtora e operação/replay.

## Retomada modular 07/12 — formação P0

PRs #54 (Academia) e #55 (Plantão SOS) publicados e validados em suas árvores exatas: `010c7c1` 168/168 + 12/12 QA; `e297990` 169/169 + 11/11 QA. Árvore combinada `b626004`: 207/207 Node e 78/78 QA, sem conflito. Ambos injetam UI sem editar `index.html` e preservam a campanha.

Pendências registradas: 1 exercício da Academia depende de três equipamentos do catálogo expandido (vai no PR de catálogo). Próximas unidades: Tutorial A1–A8, instrutor contextual, slides/quizzes, certificações e competências; depois catálogo por famílias, fases, Sports Engine/replay, motor avançado, planejamento, produtora e produção integrada.

Nenhum merge, force push, deploy ou alteração na main/laboratório 3D. PR #30 segue como índice.

## Retomada 07/12 — hub de formação

PR #56 publicado (`2a14b1b`): único botão de formação, menu contextual e registro `onairFormationModules`. QAs de #54 e #55 atualizados em commits não destrutivos (`1dd6512`, `20f8a0b`) para usar o hub quando presente. Árvore combinada `d039050`: 207/207 Node e 86/86 QA, sem conflito. PR #30 atualizado.

Próxima ação exata: extrair Tutorial A1–A8 e instrutor contextual como PR próprio, registrando ambos no hub (sem novos launchers); a seguir slides/quizzes e Formação B1–B2; depois catálogo por famílias (incluindo o exercício pendente da Academia), fases, Sports Engine/replay, motor, planejamento, produtora e produção integrada.

Nenhum merge, force push, deploy, alteração na main ou no laboratório 3D.

## Retomada 07/12 — Tutorial A1–A8

PR #57 publicado (`63bedad`): oito etapas guiadas, validação real, destaque de portas, progresso local e restauração da campanha. Funciona com ou sem o hub; quando presente, é descoberto por ele sem launcher duplicado. Árvore combinada `ff2c8fc`: 212/212 Node, tutorial 10/10 e hub 8/8.

Próxima ação exata: extrair slides didáticos e quizzes em PRs próprios (registrando-os no hub), depois Formação B1–B2; em paralelo iniciar catálogo por famílias e recuperar o exercício pendente da Academia; a seguir fases, Sports Engine/replay, motor, planejamento, produtora e produção integrada.

Nenhum merge, force push, deploy, alteração na main ou no laboratório 3D. PR #30 atualizado.

## Retomada 07/12 — frentes paralelas B e D

PRs #58 (catálogo video/rede) e #59 (Sports Engine 2D/Instant Replay) publicados. Árvore combinada `148ec60`: 229/229 Node. PR #30 atualizado. Servidor do agente A (8099) encerrado.

Frente A (slides/quizzes/B1–B2): o agente atingiu o limite de uso e deixou rascunho em `prfiles/60` (src/data/slides*.js, quiz*.js, src/ui/slides.js, quiz-ui.js e testes). Não publicado: precisa de verificação de i18n e execução da suíte antes do PR.

Próximas ações exatas: (1) validar e publicar o rascunho de slides/quizzes do agente A; (2) Formação B1–B2; (3) F8–F10 com catálogo já disponível; (4) segurança/XSS e QA de integração; depois demais lotes de fases, motor avançado, planta, planejamento, produtora e produção integrada.

Nenhum merge, force push, deploy, alteração na main ou no laboratório 3D.

## Retomada 07/12 — rascunho recuperado

PR #60 publicado (`836fcc6`) com slides HTML/SVG e quizzes explicativos. Rótulos de UI migrados para o dicionário oficial (`slides.*`, `quiz.*`); mapas de conteúdo permanecem como tradução de dados. Árvore combinada `126733d`: 238/238 Node e QAs verde. PR #30 atualizado.

Correções não destrutivas no replay (`0278b07`, `8d39740`, `80c8bfb`) para importar constantes do módulo correto e evitar declaração duplicada. Jogadores antigos preservados: nenhuma modificação em saves ou fases desbloqueadas.

Próximas ações exatas: integrar tutorial A1–A8 ao início de nova carreira (A1–A8 → B1–B2 → campanha) sem obrigar jogadores antigos; Formação B1–B2; F8–F10; segurança/XSS; demais lotes de fases, motor avançado, planta, planejamento e produtora.

## Continuidade 07/12 — índice e validação de replay

Índice do PR #30 atualizado com #60 via REST API (as tentativas via GraphQL falharam por erro transitório). Documento `docs/entrega/validacao-sports-replay.md` com determinismo em 3000 ticks, buffer limitado a 1800 slots, recursos preservados e limitações do #59.

Próximas ações: integração do tutorial A1–A8 ao início de nova carreira, Formação B1–B2, F8–F10, segurança/XSS e demais lotes.

## Retomada 07/12 — integração tutorial/carreira

PR #61 publicado (`b57b726`): detecta carreira nova, abre o Tutorial A1–A8 do #57 após escolher a fase, registra progresso, não reabre após conclusão e preserva saves antigos/Modo Livre. Sem o tutorial, nada muda na bancada. Árvore combinada `f3e74fc` (18 PRs): 240/240 Node e QA 8/8. PR #30 atualizado via REST API.

Próximas ações exatas: Formação B1–B2; cargos/competências/certificações internas; F8–F10; segurança/XSS; demais lotes de fases, motor avançado, planta, planejamento e produtora.

## Retomada 07/12 — catálogo profissional

PR #62 publicado (`c8e16fe`): 52 equipamentos de áudio do extra-B, com pt/en/es e portas compatíveis. Inventário operacional em `docs/entrega/catalogo-inventario.md`: main 170, #58 3, extras 253, #62 52, restantes 198. Árvore combinada `887627a` (19 PRs): 243/243 Node, QA 6/6. PR #30 atualizado.

Próximos lotes: Rede+Energia (32), Vídeo (79+22), Suportes (38), Iluminação (24, depende de DMX), Computadores (6, depende de slot de expansão).

## Retomada 08/12 — catálogo profissional concluído

PR #63 publicado (`211589c`): 198 equipamentos restantes (Vídeo 83, Computadores 6, Rede/Energia 31, Suportes/Iluminação/Vídeo 84) com taxonomia e i18n oficiais. Inventário final: 170 main + 253 homologação = 423 entradas, 421 exclusivas; zero equipamentos elegíveis pendentes. PR #30 corrigido para referenciar #63 (registro anterior dizia #66 por engano). Árvore combinada `fa5003b` (20 PRs): 249/249 Node, QAs 18/18. Servidores temporários 62012–62016 encerrados.

Nota de qualidade: o motor já trata `dmx` como porta de controle (`CONTROL` em `ports.js`), então iluminação não depende de contrato novo. Os encaixes do #50 cobrem os equipamentos originais; estendê-los às novas câmeras exige PR dedicado sobre a branch do #50, sem obrigatoriedade para o catálogo.

Próximas ações da missão pedagógica: Formação B1–B2; carreira/competências/certificações internas; F8–F10; segurança/XSS.

## Retomada 08/12 — formação B1–B2

PR #64 publicado (`5fb978b`): fases B1 e B2 com i18n oficial, soluções de referência e módulo registrado no hub (#56) e no onboarding (#61). Árvore combinada `ba70737` (21 PRs): 254/254 Node, sem conflito. QA 9/9 isolado, 10/10 combinado, onboarding 8/8. PR #30 atualizado via REST; correção feita para referenciar #64 (o GitHub numerou o PR como #64, não #65). Evidências em `docs/entrega/validacao-formacao-b1-b2.md`.

Próximas ações da missão pedagógica: carreira/competências/certificações internas; F8–F10; segurança/XSS; demais lotes de fases, motor avançado, planta, planejamento e produtora.

## Retomada 08/12 — campanha F8–F10

PR #65 publicado (`6a827da`): F8–F10 extraídas com i18n oficial, referências aprovadas em todas as dificuldades e montagem real da F8 pela UI (18 cabos, 12/12 requisitos). Árvore combinada `587a4c1` (22 PRs): 259/259 Node, sem conflito. QA 12/12 isolado e combinado, onboarding 8/8. Evidências em `docs/entrega/validacao-campanha-f8-f10.md`. PR #30 atualizado via REST.

Auditoria de campanha: restam F11–F16 (6), C1–C31 (31). Próximos lotes: F11–F13, F14–F16, C1–C3, C4–C6 e assim por diante, mantendo três fases por PR quando coerente.

## Retomada 08/12 — simulação operacional

PR #66 publicado (`8802583`): contrato `onair.operation.stations/1`, fontes derivadas da bancada real, relógio/eventos/comandos únicos e adaptador puro `onair.replay.integration/1`. Funciona sem Sports Engine e sem Replay. Árvore combinada `47ef26f` (23 PRs): 265/265 Node, sem conflito. QA 7/7 isolado e combinado. Auditoria #59 × #33 e evidências em `docs/entrega/validacao-operacao.md`. PR #30 atualizado via REST.

Próximos PRs desta frente: integração replay #59 → estação de corte, grafismo, áudio, streaming, PTZ, diretor, browser sources/controladores e produção integrada. Nenhum 3D/Supabase.

## Retomada 08/12 — motor PoE

PR #67 publicado (`ca5a74f`): contrato `onair.power.poe/1`, classificação energia/dados/controle, orçamento de portas, casos positivos e negativos e mensagens pt/en/es. Exercício da Academia `ptz-poe-ndi` revisado e preservado. Árvore combinada `f6e4edc` (24 PRs): 271/271 Node, sem conflito. QA 5/5 isolado e 6/6 combinado. Evidências em `docs/entrega/validacao-poe.md`. PR #30 atualizado via REST.

Próximas unidades desta frente: rede (NDI/Dante), áudio profissional, roteamento interno, distâncias, redundância, validação de importações, XSS, CSP e integridade de saves. Supabase permanece em Draft separado, sem infraestrutura hospedada.

## Orquestração — atualização de referências (08/12)

Referências informadas na missão estavam desatualizadas: checkpoint `27a01e1` → **`4398dac`**; árvore combinada `148ec60` → **`f6e4edc`** (24 PRs, #31–#67 exceto #33/#36–#38); resultado `229/229` → **`271/271`** Node. PR #30 é o índice central, #59 permanece como Sports Engine 2D/Instant Replay. Nenhuma alteração na main, merge, force push, deploy ou laboratório 3D.

### Distribuição de agentes

Cinco executores `general` (os `eddy-coder`/`eddy/auto-code` retornaram `Model unavailable`; trabalho redistribuído, sem contornar quota):
1. Formação/carreira — `eddy/pr-career-competencies` (temp agent1).
2. Catálogo/slots — `eddy/pr-catalog-slots` (temp agent2).
3. Campanha F11–F13 — `eddy/pr-phases-f11-f13` (temp agent3).
4. Operação/replay — `eddy/pr-replay-station` (temp agent4).
5. Motor/segurança/QA — `eddy/pr-input-validation` (temp agent5).

Regras: no máximo dois diretórios físicos de trabalho; nenhum worktree por agente; extração por índice Git temporário e plumbing; cada agente escreve somente em seu diretório temporário e cria branch local sem push; publicação, árvores combinadas e checkpoint centralizados pelo orquestrador. Arquivos compartilhados (`app.js`, `graph.js`, `briefings.js`, `solutions.js`, `index.html`, dicionários, saves) não são editados por dois agentes simultaneamente.

### Próxima ação do orquestrador

Aguardar os cinco relatórios; verificar cada branch por merge-tree e materialização, executar npm test/QA/i18n/negativos, corrigir, publicar apenas SHA testado, atualizar PR #30 e esta matriz. Conflito previsto: #65 e F11–F13 disputam a linha de `UPCOMING`/`tests/fases-f5-f7.test.mjs`; coordenar centralmente sem editar branch alheia.

## Retomada 08/12 — orquestração das cinco frentes

Cinco executores `general` concluíram e entregaram branches locais sem push (os `eddy-coder` falharam por `Model unavailable: eddy/auto-code`). Publicação centralizada: #68 carreira/certificações (`2015d2b`), #69 slots do catálogo (`30660e6`), #70 validação de entradas (`33bcebc`), #71 estação de replay (`01b0223`), #72 F11–F13 (`a6fbbfc`, empilhada sobre #65). Todos os SHAs publicados foram re-testados.

Conflitos resolvidos centralmente: chaves `formation.cc.*` realocadas para região não disputada de `strings.js` (com vírgula corrigida); F11–F13 empilhada sobre #65 para não disputar apêndices de `briefings.js`/`solutions.js`, com `UPCOMING` e `tests/fases-f5-f7.test.mjs` ajustados para anunciar F14 na branch empilhada. Nenhuma branch alheia foi alterada.

Árvore combinada `bab99f2` (29 PRs): **336/336** Node, sem conflito. QAs no navegador: carreira 6/6, slots 6/6, entradas 6/6, replay 4/4, F11–F13 7/7. PR #30 atualizado via REST. Servidor 62047 encerrado.

Próximas unidades da matriz: planejamento técnico (planta 2D, visita, materiais, cabos, presets), produtora (loja, contratos, equipe, logística, financeiro), ciclo completo e fundação online em Draft separado. Innfraestrutura hospedada, SMTP e 3D permanecem fora de escopo.

## Retomada 08/12 — segunda onda

Cinco agentes `general` concluíram: #73 F14–F16 (`7dd773d`, empilhado em #72), #74 integridade de saves (`7f930ee`), #75 C1–C3 (`b98f6b4`, empilhado em #73), #76 C4–C6 (`c2d9147`, empilhado em #75), #77 browser sources locais (`21d7a40`). Todos os SHAs publicados foram re-testados na árvore combinada `554b568` (33 PRs): **399/399** Node, sem conflito.

QAs no navegador: carreira 6/6, slots 6/6, F11–F13 7/7, F14–F16 8/8, C1–C3 44/44, C4–C6 25/25, replay 4/4, browser sources 17/17, entradas 6/6, saves 5/5. PR #30 atualizado via REST. Servidores 62047–62050 encerrados.

Correções centralizadas nas branches empilhadas: `toString` dos rótulos C1–C3/C4–C6, `UPCOMING` coerente (`f17-volei`), verificações por presença em vez de posição e QA compatível com campanha estendida. Nenhuma branch alheia alterada.

Próximas unidades: C7–C31 (25 fases, com campaign3–7 e solutions-campaign4–7), planejamento técnico, produtora, ciclo completo e fundação online em Draft separado. Supabase hospedado, SMTP, 3D e laboratório permanecem fora de escopo.

## Retomada 08/12 — terceira onda (módulos de campanha)

Cinco agentes `general` entregaram módulos isolados: #78 C7–C9 (`ab9ce89`), #79 C10–C12 (`22cfb27`), #80 C13–C15 (`632c318`), #81 C16–C18 (`f622227`), #82 C19–C21 (`3306503`). Publicados como **Draft**: são contratos testados e reutilizáveis, mas ainda não registram fases em `BRIEFINGS` nem referências em `REFERENCES`.

Motivo documentado: a integração forçada das 15 fases na árvore combinada produziu colisões reais de rótulos no mapa reverso de `engmsg.js` e divergências de `house mix`; em vez de publicar árvore quebrada, os módulos ficam isolados e a integração jogável será PR separado, com rótulos únicos revisados. Nenhuma especificação foi inventada para contornar colisões.

Árvore combinada `d3022a6` (38 PRs): **453/453** Node, sem conflito. 15 QAs no navegador verdes (6/6, 6/6, 7/7, 8/8, 44/44, 25/25, 4/4, 12/12, 15/15, 36/36, 13/13, 4/4, 17/17, 6/6, 5/5). PR #30 atualizado via REST. Servidores 62051–62053 encerrados.

Restam: C22–C31 (10 fases), planejamento técnico, produtora, ciclo completo e fundação online separada em Draft. Main, merge, force push, deploy, 3D, laboratório, Supabase hospedado e credenciais fora de escopo.

## Retomada 08/12 — quarta onda e fechamento da campanha de homologação

Cinco agentes `general` entregaram: #83 C22–C24 (`74b4598`), #84 C25–C27 (`d2e3d61`), #85 C28–C30 (`395354d`), #86 C31 com PoE/NDI (`1eeca56`), #87 planejamento técnico (`caebc39`). Publicados como Draft por serem módulos isolados — não registram fases em `BRIEFINGS` nem painel na UI. A campanha C1–C31 da homologação está agora integralmente extraída em módulos testados; a integração jogável depende de revisão de rótulos/`UPCOMING` e é PR separado.

Árvore combinada `4993543` (43 PRs): **507/507** Node, sem conflito. 20 QAs no navegador verdes. PR #30 atualizado via REST. Servidor 62054 encerrado.

Unidades ainda não iniciadas: produtora (loja, contratos, equipe, logística, financeiro), ciclo completo e fundação online (Supabase local/RLS/migrações/ranking) em Draft separado. Infraestrutura hospedada, SMTP e credenciais fora de escopo. 3D e laboratório intocados.

## Quinta onda — integração funcional (distribuída)

Estado remoto confirmado antes da distribuição: checkpoint `b7524e0`, árvore `4993543`, PR #30 aberto, 30 PRs abertos, 507/507 Node. Foco da onda: transformar módulos isolados em experiência jogável, não publicar mais módulos importáveis.

Propriedade exclusiva de arquivos compartilhados: Agente A (campanha) edita `briefings.js`/`solutions.js` e testes de fases; Agente B (planejamento) é o único a editar `app.js`, com painel registrado no hub e import no fim do arquivo; Agentes C (produtora), D (ciclo) e E (online) escrevem apenas arquivos novos. Nenhum agente faz push; publicação centralizada.

Branches previstas: `eddy/pr-campaign-integrated`, `eddy/pr-planning-ui`, `eddy/pr-production-company`, `eddy/pr-production-cycle`, `eddy/pr-online-foundation` (Draft). Nenhuma alteração na main, merge, force push, deploy, 3D ou laboratório. Critério: fases selecionáveis/concluíveis, motor com efeito real, planejamento acessível pela interface, produção executável do briefing ao encerramento e infraestrutura online separada e offline-first.

## Consolidação de PRs — diretriz do Wesley (08/12)

Estado real verificado: **51 PRs abertos** (`gh pr list --state open --limit 200`), não 30 — o número anterior vinha do limite padrão do CLI. Nova regra: um PR por funcionalidade coerente, não por arquivo/lote de três itens. Commits e autoria preserved; apenas a quantidade de contribuições é reduzida.

Prioridade: consolidar #65, #72, #73, #75, #76 e #78–#86 em **um** PR de campanha (`eddy/pr-campaign-integrated`), com F8–F16 + C1–C31 jogáveis. O agente A recebeu a diretriz atualizada; não houve relançamento de executores (limite de cinco respeitado). Plano completo das demais áreas em `docs/entrega/consolidacao-prs.md`. Nenhum PR antigo será fechado ou sobrescrito sem autorização.

## Quinta onda — integração funcional concluída (08/12)

Publicados: #88 campanha consolidada (`47225ab`, substitui #65/#72/#73/#75/#76/#78–#86), #89 planejamento na interface (`98ef54d`, substitui Draft #87), #90 produtora (`e6d8221`), #91 ciclo completo (`7e5412d`), #92 fundação online em Draft (`6e90978`). O PR #56 foi atualizado de forma não destrutiva para `207d17d` (QA do hub compatível com os módulos integrados).

Árvore combinada `ee5d16b`/`2aaa121`: **580/580** Node, sem conflito. QAs no navegador: campanha integrada com C1/C15/C31 concluídas por interação real, planejamento 34/34, produtora 11/11, ciclo 14/14, online 21/21, hub 8/8, e as suítes anteriores. Alguns QAs antigos de harness (`qa_v02_*`, `qa_v03`, `qa_equipment_slots`, `qa_tutorial`) falham por âncoras/tempos na árvore combinada — documentado como pendência de QA, não como funcionalidade quebrada. Servidores 62054–62072 encerrados.

Índice #30 reorganizado por áreas, com PRs recomendados, substituídos e Drafts. Nenhum PR antigo foi fechado. Main, merge, force push, deploy, 3D e laboratório intocados. Próximo passo: consolidações pendentes apontadas no índice (catálogo #58/#62/#63; organização espacial #45/#51/#52; segurança #70/#74) e decisão do Wesley sobre o Draft #92.

## Complemento — consolidação adicional (08/12)

Aplicada a nova regra de granularidade na publicação: #93 consolida catálogo (`b3380b4`, 174/174, 5 QAs, substitui #58/#62/#63); #94 consolida organização espacial (`be331af`, 178/178, 3 QAs, substitui #45/#51/#52); #95 consolida segurança de dados (`52e28f6`, 214/214, 2 QAs, substitui #70/#74). Commits originais preservados como pais do commit de integração — sem squash, sem apagar branches.

#88 já era autossuficiente (70 arquivos vs `main`, inclui os 11 módulos de campanha), não depende dos onze Drafts para incorporação; #89 substitui o Draft #87. Nenhum PR antigo foi fechado. Índice #30 reorganizado com os substitutos. Servidores 62073–62075 encerrados.

Próximas consolidações avaliáveis: formação/onboarding (#61/#68) e operação/replay (#59/#66/#71/#77), apenas quando não houver revisão ativa do Wesley. Fundação online permanece um Draft único.

## Onda de fechamento — árvore recomendada (08/12)

Referências confirmadas: checkpoint `648d3be`, 59 PRs abertos, #88–#95 em Draft. Árvore final construída **somente com PRs recomendados** (consolidado e substituído nunca juntos): `1da0076`, **573/573** testes Node, sem conflito. O PR #42 (`a11y-focus`) foi reposicionado de forma não destrutiva para `ea3c946` (link CSS em âncora separada); PR #39 (zoom) ainda conflita em `app.js`/`strings.js` com a cadeia integrada e por isso ficou fora da árvore recomendada até correção — branch preservada.

Cinco agentes distribuídos para: A auditoria final de catálogo/campanha, B causas e correção dos QAs falhando, C jornada planejamento/produtora, D homologação operacional e teste prolongado real, E validação local de Supabase (ou bloqueio documentado). Checkpoints exclusivos nesta branch; nenhum push dos agentes.

## Limpeza administrativa dos PRs (08/12)

Inventário remoto confirmado: 59 PRs abertos; nenhum dos 24 candidatos tinha revisão ativa do Wesley (único comentário, em #45, era nosso; #49 preserva integralmente a funcionalidade de #44). Fechados com comentário indicando o substituto: #44→#49; #45/#51/#52→#94; #58/#62/#63→#93; #65/#72/#73/#75/#76/#78–#86→#88; #70/#74→#95; #87→#89. Branches, commits e comentários preservados. **PRs abertos: 35** (redução de 24, ~41%).

PR #30 reorganizado com o estado final: contribuições recomendadas, ordem de incorporação, dependências, Drafts, substituídos e limitações. Árvore recomendada `1da0076`: 573/573 Node. Cinco agentes seguem na onda de fechamento técnico (auditoria de campanha/catálogo, correção de QAs, jornada planejamento/produtora, homologação operacional e validação local de Supabase); nenhum push dos agentes.

## Fechamento técnico concluído (08/12)

Árvore final `1931c16` (branch `eddy/pr-final-candidate`, publicada sem PR novo): **585/585** testes Node e **todos os QAs** aprovados na árvore exata, incluindo qa_v02_*, qa_v03, qa_equipment_slots, qa_tutorial, campanha integrada, jornada empresa, planejamento, operação, online, saves e slots.

Correções reais aplicadas: #90 aceitava unidade em manutenção (`5389d7b`, teste de regressão); #56 corrigiu transbordo do cabeçalho em 390 px (`6a44b30`), eliminando as 7 falhas mobile remanescentes; QA C31 passou a verificar presença da fase integrada. Causas dos QAS antigos comprovadas e documentadas em `docs/entrega/fechamento-qa.md`.

Evidências publicadas como branches (sem novos PRs): `eddy/pr-campaign-closure` (49 fases = 9 anteriores + 40 novas; 421 equipamentos; 49/49 auditadas), `eddy/pr-journey-validation` (42/42; etapas sem UI identificadas), `eddy/pr-supabase-closure` (migrations 0001–0007 executadas, OTP/RLS/concorrência/autoridade reais; D1 corrigido; D11/D12 pendentes), `eddy/pr-qa-final`, `eddy/pr-operations-validation` (30 min reais: 1800,131 s, 60 fps, buffer 1800/1.058.400 bytes, 0 erros).

#92 permanece Draft e não homologado para incorporação. PR #30 reescrito com ordem de incorporação, dependências e histórico de substituídos. 35 PRs abertos, 24 fechados com comentário de substituto. Nenhuma alteração na main, merge, force push, deploy, 3D ou laboratório. Fim da expansão — laboratório 3D segue independente.

## Correção final de defeitos conhecidos (08/12)

Missão cirúrgica concluída, sem nova funcionalidade. Corrigidos na árvore `4c4d03c`: `CameraSelect` não cria fonte fantasma (#71 `0c50d7a`), RJ45 desconectado derruba `streamHealth` e microfone desconectado deixa de ser canal ativo (#66 `8b62733`), referências órfãs f17/f18/f19/f20 em carreira/avaliações/certificações (#68 `d6ec26c`), Supabase D11 com grant de EXECUTE na 0007 (#92 `cd8b12e`). Decisões documentadas: C10 não exige redundância física (fonte só pede `net4g`); Produtora mantida Draft sem UI acessível; D12 fora do #92; cobertura Playwright real em C1/C15/C31 e demais fases por motor.

Árvore final `4c4d03c`: **588/588** Node e **todos os QAs** aprovados (varredura completa na árvore exata). PR #30 atualizado; checkpoint final. Nenhuma alteração na main, merge, force push, deploy, 3D ou laboratório. Expansão 2D encerrada — manutenção corretiva apenas; laboratório 3D segue independente.
