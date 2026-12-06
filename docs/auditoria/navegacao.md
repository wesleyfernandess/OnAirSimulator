# Auditoria de navegação — OnAirSimulator

Data: 06/12/2026. Agente 1. Baseline `73136e9`. Escopo: apenas os arquivos
autorizados (`docs/auditoria/navegacao.{md,json}`, `docs/entrega/ia-nova.md`,
`src/ui/home.{js,css}`, `tests/e2e/qa_home_ia.py`, `homologacao/evidencias/home-ia-*.png`).
Nenhum commit/push; `index.html`, `src/ui/app.js`, `src/ui/extras.js`, `main`,
worktrees e testes Node intactos.

## 1. Método e as 10 perguntas

Todo elemento de navegação encontrado em `index.html`, `src/ui/app.js`,
`src/ui/extras.js` e nos painéis injetados foi submetido às mesmas 10 perguntas.
As respostas estão nas colunas Q1–Q10 das matrizes abaixo.

| # | Pergunta | O que é avaliado |
|---|---|---|
| Q1 | Finalidade | O que o usuário consegue fazer com esse controle? |
| Q2 | Momento | Em que ponto da jornada ele faz sentido (antes, durante, depois)? |
| Q3 | Principal ou contextual? | É uma entrada de primeiro nível ou uma ação dentro de uma etapa? |
| Q4 | Duplicação | Existe outro caminho para o mesmo resultado? Onde? |
| Q5 | Integração | Quem dispara/quem recebe (id, modal, módulo, callback)? |
| Q6 | Agrupamento | Com quais controles ele deveria viver? |
| Q7 | Visibilidade | Como aparece hoje: header, catlinks, toolbar, modal, painel? |
| Q8 | Iniciante ou profissional? | Serve ao primeiro dia ou ao operador avançado? |
| Q9 | Remoção | O que se perde se ele desaparecer? Pode sair do menu principal? |
| Q10 | Destino na nova IA | Para onde vai o clique depois da mudança? |

**Regra de ouro aplicada:** nenhuma funcionalidade desaparece sem caminho. O que
muda é o *nível*: ferramentas deixam de ser entradas de menu e passam a ser
contextuais dentro das cinco áreas.

## 2. Diagnóstico do estado anterior

- O header (`index.html:94–105`) concentra 8 ações heterogêneas: navegação
  (`bFases`, `bCareer`, `bOnline`), conteúdo (`bBrief`), parâmetro (`bDiff`),
  utilitário (`bReport`), destrutiva (`bReset`) e primária (`bTest`).
- `.catlinks` é o ponto de maior crowdedness: 4 botões estáticos (`bAcademy`,
  `bSandbox`, `bSos`, `bEncy`) **mais 14 launchers injetados por `extras.js`**
  (`bEstacoes`, `bFontes`, `bHome`, `bSportsDemo`, `bPlanta`, `bComparador`,
  `bEditor`, `bReplayHost`, `bSinal`, `bCompetencias`, `bCiclo`,
  `bProducaoJogavel`, `bProducao`, `bCapa`) — 18 entradas numa única faixa,
  misturando área, ferramenta e demo.
- A bancada tem 12 controles contextuais legítimos (organizar, chicote,
  seleção/alinhamento, 5 filtros de cabo) que estavam corretamente fora do menu
  principal e permanecem onde estão.
- Há 9 modais (`brief`, `result`, `career`, `fases`, `report`, `encyclopedia`,
  `academy`, `sandbox`, `sos`) e 5 painéis injetados (dia, loja, produtora,
  ensaio, módulo genérico `#onair-extra-module`).
- A home anterior (`home.js@73136e9`) já separava 6 ações “avançadas” num
  `<details>` “Ferramentas”, mas ainda expunha 11 ações planas e idas legadas
  (`career-new`, `operation`, `sandbox`, `sos`, `encyclopedia`, …).
- Duplicações reais: `bFases` vs `bCareer` vs `bOnline` (progresso), `bSandbox`
  vs `bEditor` vs `bPlanta` (experimentação), `bProducao` vs `bSportsDemo` vs
  `bProducaoJogavel` (demo/produção), `bEncy` vs catálogo (mesmos dados),
  `bSos` vs Academia (exercícios).

## 3. Matriz ANTES — 10 perguntas por elemento

Siglas: **P** = principal, **C** = contextual, **S** = secundário.

| Elemento (id) | Q1 Finalidade | Q2 Momento | Q3 P/C/S | Q4 Duplicação | Q5 Integração | Q6 Agrupamento | Q7 Visibilidade | Q8 Público | Q9 Remoção | Q10 Destino na nova IA |
|---|---|---|---|---|---|---|---|---|---|---|
| `#bFases` | escolher fase | início/retomada | P | `bCareer`, `cFases` | modal `#fases` | Carreira | header | iniciante | perde seletor de fase | **Carreira** (`onStart` → `bFases`; `area:carreira`) |
| `#bDiff` | dificuldade da fase | antes de jogar | C | — | `select#bDiff` | briefing/fase | header | profissional | perde ajuste | ferramenta contextual em Carreira |
| `#bBrief` | ler roteiro | antes de montar | C | slides em modais | modal `#brief` | briefing | header | iniciante | perde briefing | ferramenta contextual “briefing” em Carreira |
| `#bCareer` | XP/cargo/certificações | depois da fase | S | `bFases`, `cFases` | modal `#career` | Carreira | header | ambos | perde progressão | **secundário:perfil** |
| `#bOnline` | conta/sync/rankings | qualquer | S | `fOnline` | modal/auth | Conta | header | profissional | perde rankings | **secundário:config** / **secundário:ranking** |
| `#bReport` | bug/sugestão | qualquer | S | `rReport` | modal `#report` | Ajuda | header | ambos | perde canal | **secundário:ajuda** |
| `#bReset` | zerar bancada | durante montagem | C | — | `app.js` | bancada | header | ambos | perde limpeza | ferramenta contextual “montagem” em Modo Livre |
| `#bTest` | testar transmissão | fim da montagem | C | `aNext`, `soNext` | motor de sinal | avaliação | header (CTA) | ambos | perde avaliação | ferramenta contextual “avaliação” em Carreira/Simuladores |
| logo/wordmark | identidade | sempre | P | — | asset SVG | marca | header | todos | perde identidade | logo no topo da home |
| `#catQ` | buscar equipamento | montagem | C | busca da enciclopédia | filtro local | catálogo | painel esquerdo | ambos | perde busca | ferramenta contextual em Modo Livre/Produção |
| `#catTabs [data-catview=equip]` | ver equipamentos | montagem | C | — | `setCatView` | catálogo | aba | ambos | perde aba | ferramenta contextual |
| `#catTabs [data-catview=team]` | ver equipe | montagem | C | produtora/equipe | `setCatView` | catálogo | aba | profissional | perde aba | ferramenta contextual em Produtora |
| `#bAcademy` | exercícios curtos | treino | P | `bSos`, tutoriais | modal `#academy` | Academia | catlinks | iniciante | perde treino | **área:academia** |
| `#bSandbox` | bancada livre | experimentação | P | `bEditor`, `bPlanta` | modal `#sandbox` | Modo Livre | catlinks | ambos | perde liberdade | **área:livre** |
| `#bSos` | chamados de emergência | treino avançado | P | Academia | modal `#sos` | Academia | catlinks | profissional | perde plantão | área:academia → ferramenta “SOS” |
| `#bEncy` | consulta de equipamentos | consulta | C | catálogo | modal `#encyclopedia` | Academia | catlinks | ambos | perde consulta | área:academia → ferramenta “enciclopédia” |
| `#bEstacoes` | 7 estações de operação | operação | P | `bSportsDemo` | link `operacao/estacoes.html` | Simuladores | catlinks | profissional | perde operação | **área:simuladores** |
| `#bFontes` | saídas p/ OBS/vMix | operação | C | — | link `operacao/fontes.html` | Simuladores | catlinks | profissional | perde fonte | área:simuladores → ferramenta “fontes” |
| `#bHome` | abrir home | entrada | P | — | `openHome()` | marca | catlinks | ambos | perde entrada | home é a entrada (botão Início permanece no app) |
| `#bSportsDemo` | partida local | demonstração | C | `bProducao` | `mountSportsDemo` | Simuladores | catlinks | ambos | perde demo | **demo rotulada** → `onDemo()` |
| `#bPlanta` | planta + presets | planejamento | C | `bEditor` | `mountPlan` | Modo Livre | catlinks | profissional | perde planta | ferramenta contextual “planejamento” em Modo Livre |
| `#bComparador` | comparar soluções | planejamento | C | — | `mountComparator` | Carreira | catlinks | profissional | perde comparação | ferramenta contextual “planejamento” em Carreira |
| `#bEditor` | editor de cenários | experimentação | C | `bSandbox`, `bPlanta` | `mountEditor` | Modo Livre | catlinks | profissional | perde editor | ferramenta contextual em Modo Livre |
| `#bReplayHost` | ponte de replay | operação | C | `bEstacoes` | `mountReplayHost` | Simuladores | catlinks | profissional | perde replay | ferramenta contextual “operação” em Simuladores |
| `#bSinal` | monitor de sinal | montagem/ensaio | C | `#bTest` | `mountSignalMonitor` | Simuladores | catlinks | profissional | perde diagnóstico | ferramenta contextual “montagem/ensaio” |
| `#bCompetencias` | avaliações por capítulo | progressão | C | `bCareer` | `mountAssessments` | Carreira | catlinks | profissional | perde avaliação | ferramenta contextual “avaliação” em Carreira |
| `#bCiclo` | ciclo do evento | execução | C | `bProducao` | `mountEventCycle` | Produtora | catlinks | profissional | perde ciclo | ferramenta contextual “operação” em Produtora |
| `#bProducaoJogavel` | produção jogável | execução | P | `bProducao` | `mountProductionPlay` | Simuladores | catlinks | profissional | perde jogo | **área:simuladores** → produção jogável |
| `#bProducao` | demo integrada | demonstração | C | `bSportsDemo` | `mountIntegratedProduction` | Produtora | catlinks | ambos | perde demo | **área:produtora** → demo integrada |
| `#bCapa` | capa da fase | consulta | C | — | `coverFor` | Carreira | catlinks | ambos | perde capa | ferramenta contextual em Carreira |
| `#tCat` / `#railCat` | recolher catálogo | montagem | C | — | `togglePane('cat')` | painéis | borda | ambos | perde espaço | ferramenta contextual (painel) |
| `#bOrganize` | organizar por zona | montagem | C | — | `app.js` | bancada | toolbar | ambos | perde atalho | permanece contextual em Modo Livre |
| `#bHarness` | separar chicote | montagem | C | — | `aria-pressed` | bancada | toolbar | profissional | perde desenho | permanece contextual |
| `#bSelClear`,`#bAlignL`,`#bAlignC`,`#bAlignR`,`#bDistX` | alinhar seleção | montagem | C | — | seleção múltipla | bancada | toolbar | profissional | perde edição | permanece contextual |
| `[data-cable-filter]` (all/video/audio/rede/energia) | filtrar cabos | montagem | C | — | `aria-pressed` | bancada | toolbar | ambos | perde filtro | permanece contextual |
| `#finishBadge` | acabamento (informação) | montagem | C | — | somente leitura | bancada | toolbar | profissional | perde diagnóstico | permanece informativo |
| `#tSide` / `#railSide` | recolher checklist | montagem | C | — | `togglePane('side')` | painéis | borda | ambos | perde espaço | ferramenta contextual “montagem” |
| `#bCard` | carta de ajuda | montagem | C | — | `app.js` | checklist | painel direito | iniciante | perde ajuda | ferramenta contextual em Carreira/Academia |
| `#mist` / `#lastErrorsWrap` | erros de conexão | montagem/teste | C | `#connPanel` | `app.js` | diagnóstico | painel direito | ambos | perde diagnóstico | ferramenta contextual “falhas” |
| `#cpClose` | fechar diagnóstico | falha | C | — | `hideConnectError` | diagnóstico | painel flutuante | ambos | deixa erro preso | permanece contextual |
| `#tAct` | ação do toast | feedback | C | — | `showToast` | notificação | toast | ambos | perde desfazer | permanece contextual |
| `#brief` (`#bStart`,`#bStepQuiz`) | iniciar/ quiz da etapa | briefing | C | modais de resultado | `openBrief` | briefing | modal | iniciante | perde roteiro | ferramenta contextual “briefing” |
| `#result` (`#rClose`,`#rCard`,`#rQuiz`,`#rCareerQuiz`,`#rFases`,`#rCareer`,`#rReport`) | resultado/próximo passo | encerramento | C | `bFases`,`bCareer`,`bReport` | `applyResult` | avaliação | modal | ambos | perde recompensa | ferramenta contextual “avaliação” em Carreira |
| `#result` (links “Operar o que montou”, “Simulador de corte”) | ir para operação | encerramento | C | `bEstacoes` | `href` externo | Simuladores | modal | profissional | perde ponte | **área:simuladores** |
| `#career` (`#cClose`,`#cFases`,`#cRecords`,`#wNo`,`#wYes`,`#wWipe`) | progresso/zerar | progressão | S | `bFases`,`bCareer` | `openCareer` | Carreira | modal | ambos | perde recordes | **secundário:perfil** + ranking |
| `#fases` (`[data-play]`,`#fOnline`,`#fClose`) | selecionar/jogar fase | início | P | `bFases`,`bCareer` | `openFases` | Carreira | modal | iniciante | perde campanha | **Carreira** |
| `#report` (`#rpMailto`,`#rpCopyAddr`,`#rpCopyText`,`#rpIssue`,`#rpClose`) | reportar | qualquer | S | `bReport` | `openReport` | Ajuda | modal | ambos | perde canal | **secundário:ajuda** |
| `#encyclopedia` (busca/filtro/`[data-pick]`/glossário) | consultar catálogo | consulta | C | `catQ` | `openEncyclopedia` | Academia | modal | ambos | perde consulta | área:academia → ferramenta |
| `#academy` (`#aNext`,`#aBack`,`#aRetry`,`#aLeave`) | navegar exercícios | treino | C | `bAcademy` | `openAcademy` | Academia | modal | iniciante | perde treino | **área:academia** |
| `#sandbox` (`#sCloseRes`,`#sToCampaign`) | sair da bancada livre | experimentação | C | `bSandbox` | `openSandbox` | Modo Livre | modal | ambos | perde retorno | **área:livre** |
| `#sos` (`#soNext`,`#soBack`,`#soRetry`,`#soLeave`) | navegar chamados | treino | C | `bSos` | `openSos` | Academia | modal | profissional | perde plantão | área:academia → ferramenta “SOS” |
| `#dayPanel` (`#dpCollapse`,`#dpToggle`,`[data-speed]`,`[data-choice]`) | agenda do dia | execução | C | `#bCiclo` | `mountDayPanel` | Produtora | painel | profissional | perde agenda | ferramenta contextual em Produtora |
| `#shopOpen` / loja | comprar equipamento | gestão | C | catálogo | `mountShop` | Produtora | botão+modal | profissional | perde compra | ferramenta contextual em Produtora |
| `#productionModal` (tabs + ações) | contratos/equipe/estoque | gestão | C | `bProducao` | `mountProduction` | Produtora | modal | profissional | perde gestão | **área:produtora** |
| ensaio (`#rhClose`, botões de falha) | ensaio de estabilidade | ensaio | C | `#bSinal` | `mountRehearsalPanel` | Simuladores | painel | profissional | perde ensaio | ferramenta contextual “ensaio” |
| `#onair-extra-module` (× Fechar) | fechar módulo | qualquer | C | — | `openModule` | módulos | overlay | ambos | trava navegação | permanece mecanismo dos módulos |

**Total mapeado: 56 linhas / 78 ids ou grupos de ids** (contagem detalhada em
`navegacao.json`). Classificação anterior: 17 principais, 13 secundários,
26 contextuais.

## 4. Matriz DEPOIS — a nova home

A home passa a ter exatamente **5 cards grandes** e nada dezenas de botões:
Perfil, Configurações, Idioma, Rankings e Ajuda são secundários no topo;
próximos objetivos, demo rotulada e métricas são somente leitura.

| Elemento (nova home) | Q1 | Q2 | Q3 | Q4 | Q5 | Q6 | Q7 | Q8 | Q9 | Q10 / comportamento real |
|---|---|---|---|---|---|---|---|---|---|---|
| wordmark | identidade | sempre | P | — | asset SVG | topo | logo | todos | perde marca | logo real, `logo-mark.svg` ≤640 px |
| `.oah-eyebrow` + `h1` | destaque “Da primeira conexão ao vivo.” / “Sua próxima produção começa aqui.” | entrada | P | — | `HOME_COPY` | hero | texto | todos | perde proposta | texto fixo PT/EN/ES |
| CTA `[data-action=career-continue]` | continuar campanha | entrada | P | `bFases` | `onStart()` + `onModule('area:carreira',{via:'start'})` | card Carreira | botão âmbar | iniciante | perde primeiro sucesso | abre `bFases` na integração atual |
| `[data-area=academia]` → `area:academia` | exercícios | treino | P | `bSos` | `onModule` | card | botão | iniciante | perde treino | alias legado `academy` |
| `[data-area=simuladores]` → `area:simuladores` | operar | operação | P | `bEstacoes` | `onModule` | card | botão | profissional | perde operação | alias legado `operation` |
| `[data-area=produtora]` → `area:produtora` | gerenciar | gestão | P | `bProducao` | `onModule` | card | botão | profissional | perde gestão | sem alias no roteador atual (ponte pendente) |
| `[data-area=livre]` → `area:livre` | experimentar | livre | P | `bSandbox` | `onModule` | card | botão | ambos | perde liberdade | alias legado `free` |
| `secondary:perfil` | progresso | qualquer | S | `bCareer` | `onModule` | topo | ícone+rótulo | ambos | perde perfil | alias `profile` → `bCareer` |
| `secondary:config` | ajustes | qualquer | S | `bOnline` | `onModule` | topo | ícone+rótulo | profissional | perde conta | alias `settings` → `bOnline` |
| `secondary:ranking` | rankings | qualquer | S | `bOnline` | `onModule` | topo | ícone+rótulo | profissional | perde ranking | alias `settings` → `bOnline` |
| `secondary:ajuda` | ajuda/reportar | qualquer | S | `bReport` | `onModule` | topo | ícone+rótulo | ambos | perde ajuda | sem alias no roteador atual |
| `secondary:idioma` + `[data-lang-set]` | trocar idioma | qualquer | S | seletor do app | `onModule(open/select)` + `onair:lang` | topo | popover | todos | perde idioma | PT/EN/ES persistidos |
| `.oah-goal` ×3 | próximos objetivos | entrada | C | — | leitura de `onair-carreira-v1` | bloco | lista | iniciante | perde direção | somente leitura |
| `[data-action=demo]` | demonstração opcional | entrada | C | `bSportsDemo` | `onDemo()` | card | botão rotulado | ambos | perde vitrine | sem login/recompensa |
| `.oah-metric` ×3 | números reais | entrada | C | — | `METRICS` | rodapé | texto | todos | perde prova social | 61 fases / 420 itens / 7 estações |

## 5. Destino de TODO botão antigo (nenhuma função sem caminho)

| Caminho antigo | Destino novo | Tipo |
|---|---|---|
| `bFases`, `[data-play]`, `fClose` | CTA “Continuar carreira” → `onStart()` → `area:carreira` | área principal |
| `bCareer`, `cFases`, `cRecords` | `secondary:perfil` (`area:carreira` para a campanha) | secundário |
| `bOnline`, `fOnline` | `secondary:config` / `secondary:ranking` | secundário |
| `bReport`, `rReport`, `rp*` | `secondary:ajuda` | secundário |
| `bBrief`, `#bDiff`, `#bStart`, `#bStepQuiz` | ferramenta contextual “briefing” em Carreira | ferramenta |
| `bTest`, `rQuiz`, `rCareerQuiz`, `bCompetencias` | ferramenta contextual “avaliação” em Carreira/Simuladores | ferramenta |
| `bReset`, `bOrganize`, `bHarness`, seleção, filtros, `tSide`, `finishBadge` | bancada (Modo Livre) — inalterados | ferramenta |
| `catQ`, `catTabs`, `tCat`, `railCat` | catálogo em Modo Livre/Produtora — inalterados | ferramenta |
| `bAcademy`, `#a*` | `area:academia` | área principal |
| `bSos`, `#so*`, `bEncy` | área Academia → ferramentas “SOS”/“enciclopédia” | área + ferramenta |
| `bEstacoes`, `bFontes`, `bReplayHost`, `bSinal`, ensaio, `bProducaoJogavel` | `area:simuladores` → ferramentas de operação/ensaio | área + ferramenta |
| `bProducao`, `#dayPanel`, `#shopOpen`, `#productionModal`, `bCiclo` | `area:produtora` → ferramentas de gestão/ciclo | área + ferramenta |
| `bSandbox`, `bPlanta`, `bEditor`, `bComparador`, `bCapa` | `area:livre` → ferramentas de planejamento | área + ferramenta |
| `bSportsDemo`, `bProducao` (modo demo) | demo rotulada → `onDemo()` | demo |
| `bHome` | própria home (entrada explícita) | marca |
| `cpClose`, `tAct`, `#mist`, `#lastErrorsWrap` | diagnóstico/notificação — inalterados | ferramenta |
| `#onair-extra-module × Fechar` | mecanismo dos módulos — inalterado | ferramenta |
| 11 IDs legados da home (`career-new`, `free`, `operation`, `sandbox`, `sos`, `encyclopedia`, `profile`, `settings`, `language`, `career-continue`, `academy`) | aliases em `LEGACY_ACTION_IDS`; emitidos só para `routeHomeAction` | compatibilidade |

## 6. Contagens, validação e limitações

- Elementos antigos mapeados: **56 linhas**, 78 ids/grupos; 10 perguntas respondidas para cada um.
- Nova IA: **5 áreas**, **5 secundários**, **3 objetivos**, **1 demo**, **3 métricas**.
- `ACTION_IDS` (12): 5 áreas + 5 secundários + `career-continue` + `demo`.
  `AREA_IDS`, `SECONDARY_IDS` e `LEGACY_ACTION_IDS` são exportações adicionais.
- QA: `python tests/e2e/qa_home_ia.py` → **39/39 verificações OK**, 4 capturas `home-ia-*.png`.
- `node --check src/ui/home.js` → OK.
- Limitações: (1) `area:produtora` e `secondary:ajuda` ainda não têm alias no
  roteador atual de `extras.js` — a ponte é trabalho do orquestrador; (2) os
  botões legados continuam no DOM do app por compatibilidade com 45 QAs, mas
  não aparecem na home; (3) `qa_home.py` e `qa_home_integrado.py` (antigos) são supersedidos por
  `qa_home_ia.py` e precisam de atualização dos seus donos; (4) os textos
  inéditos seguem no mapa `HOME_COPY` de `home.js` (i18n fora do escopo).
