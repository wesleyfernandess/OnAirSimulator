# PR split — UI/Formação (AGENTE C), extração modular SEM 3D

Data: 06/12/2026 · Repo: `OnAirSimulator` · Branch auditada: `eddy/homologacao-expansao` @ `cc6ffe5` · Somente leitura; único arquivo editado: este documento.

## 0. Regras, baseline e método

- **Nenhum arquivo 3D entra nos PRs candidatos.** Lista proibida: `src/ui/scene3d.js`, `src/ui/studio3d.js`, `src/ui/studio3d.css`, `src/ui/stadium3d.js`, `src/ui/stadium3d.css`, `src/data/scene-state.js`, `src/data/studio-layout.js`, `src/data/sports-3d-adapter.js` e os QAs/tests `qa_scene3d.py`, `qa_studio3d.py`, `qa_stadium3d.py`, `tests/studio3d.test.mjs`, `tests/scene-state.test.mjs`, `tests/sports-3d-adapter.test.mjs`.
- **Zona cinzenta (não é 3D, mas é Replay/Simulação):** `src/data/sports-adapter.js`, `sports-engine-bridge.js`, `src/ui/sports-demo.js`, `replay-host.js`, `src/data/production-flow.js`, `production-session.js`. Não são 3D; porém **não devem ser arrastados** para os PRs de UI/Formação sem decisão do orquestrador, porque são exatamente os módulos "ausentes" citados no pedido (Replay/Simuladores).
- **Baseline real da main:** `origin/main` = `8523b0b` (PR #38). PR #35 é `fix/painel-direito` (`f935d50`); #36/#37/#38 já incorporados. A branch local `main` está mais antiga (`a0fd8cf`, PR #25) — a referência oficial é `origin/main`.
- Evidência: leitura de código + `git show origin/main:<path>` + execução real de 141 testes Node (todos passaram; detalhe no §8).

---

## 1. Importações 3D a remover (exatas)

### `src/ui/extras.js` — único módulo 2D que **importa** 3D

Remover estas 5 linhas do bloco de imports (L23–L27):

```js
import { mountScene3d } from './scene3d.js';                       // L23
import { createSceneState, syncFrom2D } from '../data/scene-state.js'; // L24
import { mountStadium3d } from './stadium3d.js';                   // L25
import { createMatchBridge } from '../data/sports-engine-bridge.js';   // L26  (zona cinzenta, mas só serve ao estádio 3D aqui)
import { mountStudio3d } from './studio3d.js';                     // L27
```

Remover também os **usos** (senão sobram botões quebrados / `ReferenceError`):

| Trecho | Linhas | Ação |
|---|---|---|
| `NAV_GROUP`: `bEstadio3d: 'Simuladores'`; `bCena3d: 'Montagem', bEstudio3d: 'Montagem'` | 92, 95 | remover as 3 entradas |
| `contextAction`: `ambiente3d: () => openScene3d()`, `estudio3d: () => openStudio3d()` | 266–267 | remover as 2 chaves |
| `openStudio3d()`, `openStadium3d()`, `openScene3d()` | 284–306 | remover as 3 funções |
| `addButton('bEstadio3d'…)`, `addButton('bCena3d'…)`, `addButton('bEstudio3d'…)` | 360–362 | remover os 3 botões |

### `src/ui/context-tools.js` — referências 3D (sem `import`, mas geram botões)

| Trecho | Linhas | Ação |
|---|---|---|
| `STAGES.montagem: ['inspector','monitor','checklist','ambiente3d','estudio3d']` | 15 | remover `'ambiente3d','estudio3d'` → ficam 3 ferramentas (o limite do contrato) |
| `TOOLS.ambiente3d` (`module: 'src/ui/scene3d.js'`) e `TOOLS.estudio3d` (`module: 'src/ui/studio3d.js'`) | 43–44 | remover as 2 entradas |
| `tests/context-tools.test.mjs` — expectativa `montagem: [...'ambiente3d','estudio3d']` | 93 | atualizar para as 3 ferramentas 2D |

`qa_context_tools.py` não cita 3D (verificado) — segue válido.

### Outros módulos 2D

Nenhum outro módulo 2D importa 3D. `scene3d.js` → `scene-state.js` (L4), `studio3d.js` → `studio-layout.js` (L25), `stadium3d.js` → `sports-3d-adapter.js` (L33) são imports **dentro de arquivos 3D**; basta não incluí-los.

---

## 2. Bancada: o que já está na main e o que falta

| Recurso | `origin/main` (`8523b0b`) | Branch `cc6ffe5` | PR candidato |
|---|---|---|---|
| Roteamento de cabos contornando cards | **Sim** — `src/ui/route.js` (`routeCables`, `roundedPath`, commit `5fe1591`/PR #25) | Sim, versão estendida (`harness`, dobras) | C3 (rebase incremental) |
| PR #35 (`fix/painel-direito`) | botão do catálogo no trilho recolhido; **não** trouxe zoom/pan | preservado | — |
| Zoom/pan independente + enquadramento + atalhos | **Não** (`board-zoom.js` não existe na main) | `board-zoom.js` + toolbar `bZoomIn/Out/FitAll/FitSelection/Reset` + `onair:board-zoom` | C1 |
| Seleção múltipla / alinhar / distribuir | **Não** | `selection.js` + `bAlign*`, `bDistX`, `bSelClear`, `selCount` | C2 |
| Snap à grade no arrasto | **Não** | `snapPosition()` em `board.js`, chamada em `app.js:1372` | C2/C3 |
| Dobras ajustáveis | **Não** | `cableBendPoints/addBend/moveBend/clearBend` + alça SVG + teclado | C3 |
| Chicote /Organizar / filtro de cabos / selo "Acabamento" | **Não** | `board.js` (`harnessOffset`, `sameFlow`, `filterCables`, `organizeLayout`, `layoutStats`) | C3 |

**Leitura honesta:** o enunciado "main (PR #35)" é o baseline da bancada; nele só existe `route.js`. Todo o resto é código desta branch e ainda precisa ser portado. `route.js` é o único arquivo em conflito real com a main (a versão da main é mais simples) — portar C3 como **duas camadas**: (a) manter `routeCables/roundedPath` da main, (b) acrescentar `harness`/`bends` por cima.

---

## 3. Mapa de hunks compartilhados (sequenciar/rebasear)

| Arquivo | Linhas | Donos (candidatos) | Observação |
|---|---|---|---|
| `src/ui/app.js` | 2–39 (imports) | todos | cada PR adiciona só seus imports; resolver conflito por soma |
| | 59–99 (`openInspectorWithSlides`, `bStepQuiz`) | C4, C11 | inspector depende de slides apenas no helper |
| | 132–141 (`initBoardZoom`, `devices/selected`) | C1 | — |
| | 474–526 (`phaseHeader`, botões de modo) | C9, C11, C12 | catálogo contextual + handlers de Academia/Sandbox/SOS |
| | 536–545 (`phaseCatalogTypes`) | C9 | depende só de `REFERENCES`/`ALTERNATIVES` — seguro portar |
| | 611–718 (`BOARD_W`, `render`, `dotPos`) | C1 | `dotPos` divide por `zoom()` |
| | 721–883 (`drawWires`, dobras, filtro, chicote, organizar) | C1, C3 | maior hunk; evitar editar em PRs paralelos |
| | 885–922 (seleção) | C2 | — |
| | 969–970, 1334 (instrutor) | C11 | — |
| | 1372 (`snapPosition`) | C2 | — |
| | 1430–1440 (`dblclick` → `addBend`) | C3 | — |
| | 1587, 1771–1775 (quiz) | C11 | — |
| | 1605–1626, 1663, 1702 (resultados A/SOS) | C11, C12 | — |
| | 1888 (`cRecords`) | C7, C13 | — |
| | 2067–2071 (Escape) | C4, C11, C12 | C01–C03 da auditoria |
| | 2101 (`createAssemblyTimer`) | C7 | — |
| `index.html` | 10, 30 (`signal-monitor.css`, `tokens.css`) | C6, C8 | — |
| | 201 (`.catlinks` com 4 botões estáticos) | C9, C12 | simplificação visual depende de QAs atualizados |
| | 278–304 (`#boardBar`: organizar, chicote, seleção, filtros, zoom, acabamento) | C1, C2, C3 | — |
| | 64–92, 236 (media queries) | C8 | conflito provável com C1/C2/C3 |
| | 674+ (`#onair-nav-drawer`) | C9, C10 | — |
| `src/ui/extras.js` | 23–27, 92/95, 223–255, 258–282, 284–306, 331–339, 341–416 | C9, C10 | §1 + §5; `boot()` tem **um único try/catch** (L356–402) |
| `src/i18n/strings.js` | dicionário | C14 | #37/#38 da main; ver §6 |
| `tests/context-tools.test.mjs` | 93 | C10 | expectativa com 3D |

---

## 4. Tabela de candidatos

| ID / título sugerido | Arquivos | Hunks compartilhados | Dependências (2D) | Maturidade | Riscos |
|---|---|---|---|---|---|
| **C1** — `Bancada 2D: zoom/pan independente, enquadramento e atalhos` | `src/ui/board-zoom.js`, `index.html` (toolbar L296–301), `src/ui/app.js` (132–141, 716, 766–770, 1372), `tests/e2e/qa_board_zoom.py` | app.js 132–141/611–718 | `index.html` `#stage/#board/#boardWrap`; nenhum 3D | **Alta** — `qa_board_zoom.py` cobre botões, 120%→140%, arrasto convertido, `fit`, reset, teclado; **sem teste Node** | `dotPos()` e `boardPoint()` precisam dividir por `zoom()`; save por fase `onair-bancada-zoom-<phase>`; `transform:scale` exige wrapper com largura/altura ajustadas; indexar `fit()` em `api.devices/selected` |
| **C2** — `Bancada 2D: seleção múltipla, alinhar, distribuir e snap` | `src/ui/selection.js`, `tests/selection.test.mjs`, `index.html` (281–286), `app.js` (112, 885–922, 1372) | app.js 885–922/1372 | `board.js::snapPosition` (C3) ou manter snap em `app.js` | **Alta** — 6 funções puras testadas; `qa_board.py` 40/40 | Shift+clique em `.port` é ignorado de propósito; botões desabilitados com `n<2`; `snapSelection` (puro) e `snapPosition` (arrasto) são caminhos distintos — não confundir |
| **C3** — `Bancada 2D: chicote, dobras ajustáveis, organização por zonas e filtro de cabos` | `src/ui/board.js`, `src/ui/route.js` (estender versão da main), `tests/board.test.mjs`, `tests/route.test.mjs`, `index.html` (278–293), `app.js` (721–883, 1430–1440) | app.js 721–883/1430–1440; `route.js` existe na main | `data/equipment.js`, `data/ports.js`, `CATALOG`; `getBoardZoom()` (C1) para alça de dobra | **Alta** — `board.test.mjs` (274 linhas) e `route.test.mjs` (118) no `npm test`; `qa_board.py` | **`route.js` conflita com a main** (versão simpler); portar em 2 camadas. `bend` é serializado em `S.cables` — saves antigos sem `bend` devem continuar válidos; "Acabamento" é informativo e **não** entra em `stars()` |
| **C4** — `Inspector técnico 2D de equipamento` | `src/ui/inspector.js`, `app.js` (22, 59–65, 1405–1412), `tests/e2e/qa_inspector.py` | app.js 59–65 | `equipment.js`, `taxonomy.js`, `ports.js`, `graph.js`, `icons.js`; helper `openInspectorWithSlides` usa `slides.js` (C11) | **Alta** — QA 20/20 | QA espera `window.OnAirInspector`; se C11 não entrar junto, helper de slides precisa de guarda (`slideKeyFor` pode devolver null) |
| **C5** — `Enciclopédia 2D derivada do catálogo` | `src/ui/encyclopedia.js`, `app.js` (14, 515–517), `tests/encyclopedia.test.mjs`, `qa_encyclopedia.py` | app.js 515–517 | `equipment.js`, `taxonomy.js`, `ports.js`, `roles.js`, `icons.js` | **Alta** — QA 28/28; teste Node garante base única (sem catálogo paralelo) | Mesmo helper de slides de C4; modal `#encyclopedia` no `index.html` precisa existir |
| **C6** — `Monitor visual de sinal 2D (PGM/PVW, energia e diagnóstico)` | `src/ui/signal-monitor.js`, `.css`, `extras.js` (11, 270, 376), `index.html` L10, `tests/signal-monitor.test.mjs`, `qa_monitor.py` | extras.js 258–282 | `ports.js`, `equipment.js`, `solutions.js`, `briefings.js`, estado da bancada via `currentBench()` | **Alta** — contrato `onair.signal.monitor/1`, teste Node + QA | `extras.js` lê a bancada de `localStorage`; se o PR não incluir `extras.js`, precisa de `getState` injetado; não usar `scene-state.js` (proibido) |
| **C7** — `Cronômetro de montagem e recordes/certificações` | `src/ui/timer-ui.js`, `src/ui/records.js`, `src/data/timer.js`, `app.js` (16, 29, 1888, 2101), `tests/timer.test.mjs`, `qa_timer_lang.py`, `qa_records.py` | app.js 1888/2101 | `career.js`, `certifications.js`, `briefings.js`, `graph.levelFor` | **Alta** — `qa_timer_lang.py` 12/12, `qa_records.py` 24/24 | `onair-montagem-record-v1` e `onair-carreira-v1`; cronômetro pausado em briefing/carreira/fases; QA de recordes espera `window.OnAirRecords` |
| **C8** — `Acessibilidade e responsividade: foco, Escape, alvos 44px e tokens` | `src/ui/tokens.css`, `index.html` (C01–C12), `qa_acessibilidade.py`, `qa_responsividade.py` | `index.html` 64–92/236; CSS de todos os PRs | nenhuma (mudanças de marcação/CSS) | **Alta** — C01/C02/C08/C11/C12 corrigidos nesta branch; 99/99 em 11 resoluções × 3 idiomas, 7/7 foco/Escape | **Conflito difuso**: toca `index.html` inteiro; fazer primeiro (base) ou por último com rebase. C05–C07/C09/C10 ainda parciais na auditoria — não declarar concluídas |
| **C9** — `Home com 5 áreas, catálogo contextual e 5 acessos secundários` | `src/ui/home.js`, `home.css`, `assets/brand/logo*.svg`, `app.js` 536–545, `extras.js` 223–255/331–339/357, `qa_home_ia.py`, `docs/auditoria/navegacao.*` | app.js 474–545; extras.js 223–255 | `i18n/index.js` (main tem `i18n/i18n.js` — adaptador), `icons.js`, `career.js`, assets | **Média** — módulo isolado 39/39 QA; integração depende de módulos ausentes | **Ver §5**: `onDemo→openSportsDemo` (Replay) e `area:produtora→bProducao` (Produtora) podem virar botões mortos. Alias legado só dispara quando `onModule.name === 'routeHomeAction'`. QAs antigos (`qa_home.py`, `qa_home_integrado.py`) foram supersedidos |
| **C10** — `Ferramentas contextuais por etapa (somente 2D)` | `src/ui/context-tools.js`, `.css`, `extras.js` (258–282, 310, 362–382), `tests/context-tools.test.mjs` (L93), `qa_context_tools.py` | extras.js 258–282 | `plan.js`, `comparator.js`, `inspector.js`, `signal-monitor.js`, `rehearsal-panel.js`, `assessments.js`, `finance-ui.js` (todos 2D) | **Alta** — 14 testes Node + 32 QA | Remover `ambiente3d`/`estudio3d` do mapa e do teste; etapa `operacao` tem 4 ferramentas e usa paginador "Mais ferramentas (1)"; `phaseId` sozinho não resolve etapa |
| **C11** — `Formação A1–A8: briefing guiado, slides e quizzes` | `src/data/intro.js`, `slides.js`, `quiz.js`, `src/ui/slides.js`, `quiz-ui.js`, `app.js` (24–28, 59–99, 969–970, 1334, 1587, 1771–1775, 2067–2068), `tests/intro-quiz.test.mjs`, `qa_formacao.py`, `qa_tutorial.py` | app.js 59–99/2067–2068 | `career.js`, `solutions.js`, `equipment.js`, `graph.js`; modal de resultado | **Alta** — `intro-quiz.test.mjs` 180 linhas, `qa_formacao.py` 49/49, `qa_carreira_inicial.py` | Hunks profundos em `app.js`; quiz de etapa e revisão periódica são caminhos distintos; Modo Livre não pode pontuar; `qa_tutorial.py` é ponte para `qa_carreira_inicial.py` |
| **C12** — `Modos de treino 2D: Academia (21), SOS (20) e Sandbox` | `src/data/academy.js`, `sos.js`, `sandbox.js`, `src/ui/academy.js`, `sos.js`, `sandbox.js`, `app.js` (520–526, 1605–1626, 1663, 1702, 2069–2071), tests + QAs | app.js 520–526/1605–1626/2069–2071 | mesma base de C11; `icons.js`; saves `onair-academia-v1`, `onair-sos-v1`, chave própria do Sandbox | **Alta** — `academy/sos/sandbox.test.mjs` + QAs 14/14, 14/14, 12/12 | Isolamento de carreira (XP/dinheiro/cartas) é requisito; Escape fecha modais (C02); se C9 for portado sem C12, `bAcademy`/`bSos` ficam sem handler |
| **C13** — `Avaliações por competência e certificações internas` | `src/data/assessments.js`, `certifications.js`, `src/ui/assessments.js`, `extras.js` (12, 279, 377), `app.js` (7, 1888), `tests/assessments.test.mjs`, `certifications.test.mjs`, `qa_certifications.py`, `qa_competencias.py` | app.js 1888; extras.js 258–282 | `career.js`, `briefings.js`, `equipment.js`, `graph.evaluate`, `quiz.js::readQuizState` | **Alta** — testes Node + QAs 7/7 e 13/13 | `mountAssessments` é módulo de host (não modal); usa `onair-carreira-v1`; avaliações de capítulo são parciais na matriz (CAM-07) |
| **C14** — `i18n: chaves novas da home no dicionário oficial` | `src/i18n/strings.js`, `src/ui/home.js` (mover `HOME_COPY`), `tests/i18n-contract.test.mjs`, `tests/i18n.test.mjs` | `strings.js`; `home.js` 76–223 | Main #37/#38 (`src/i18n/i18n.js`, `t(chave,vars)`, `onair-idioma-v1`) | **Média** — contrato testado, mas há dois sistemas em paralelo | **Não reintroduzir** `src/i18n/index.js` da homologação sem adaptador; 0 chaves em comum entre os dois `strings.js`; ver §6 |

Ordem sugerida de criação: **C8 → C1/C2/C3 → C4/C5/C6/C7 → C11/C12/C13 → C10 → C9 → C14**. C8 primeiro fixa a base de `index.html`/tokens; C9 e C14 por último porque dependem do contrato de i18n escolhido e das áreas já existentes.

---

## 5. Home/navegação: como portar sem módulos ausentes e sem botões mortos

`home.js` é autocontido (importa só `../i18n/index.js` e `./icons.js`), mas a **ponte** `extras.js` não é:

1. **Isolar a home.** Portar `home.js` + `home.css` + `assets/brand/logo.svg`/`logo-mark.svg`. A API (`root`, `destroy`, `setLanguage`, `ACTION_IDS`) não muda. Com `onModule` anônimo, só os 12 IDs canônicos são emitidos (os aliases legados exigem `onModule.name === 'routeHomeAction'`).
2. **Feature-detect antes de registrar cada destino.** Em `routeHomeAction` (extras.js L223–255), substituir o `target.click()` cego por: `const target = document.getElementById(targets[id]); if (!target) return false;`. Já existe esse guarda — **mantê-lo** e, além disso, ocultar o card cujo destino não existe. Destinos e risco:
   | ID da home | Alvo atual | Presente se… | Risco |
   |---|---|---|---|
   | `area:carreira` / `career-continue` | `bFases` | sempre (`index.html` L97) | nenhum |
   | `area:academia` | `bAcademy` | botão estático L201, **handler em `app.js:520` (C12)** | sem C12, botão existe mas não abre |
   | `area:simuladores` | `bEstacoes` | link injetado `extras.js:203–214` → `operacao/estacoes.html` | sem a pasta `operacao/`, link quebrado |
   | `area:produtora` | `bProducao` | `addButton` em `extras.js:390` (depende de `production.js`/`production-flow.js`) | sem Produtora, `target` é null → clique sem efeito |
   | `area:livre` | `bSandbox` | estático L201 + handler `app.js:523` (C12) | sem C12, inerte |
   | `secondary:perfil/config/ranking` | `bCareer`/`bOnline` | sempre L100–101 | nenhum |
   | `secondary:ajuda` | `bReport` | sempre L102 | nenhum |
   | `secondary:idioma` | `bLang` | seletor do app | home já tem popover próprio; pode operar isolada |
   | `demo` | `onDemo()` → `openSportsDemo()` | `sports-demo.js` (Replay/Simulação) | **sem Replay, o botão "Ver demonstração" não faz nada** |
3. **Demo condicional.** `home.js:292` renderiza `[data-action="demo"]` incondicionalmente. Para não criar botão quebrado: (a) só passar `onDemo` quando `mountSportsDemo` existir **e** (b) acrescentar opção `showDemo = Boolean(onDemo)` em `mountHome` e ocultar `.oah-demo-btn`/`.oah-demo` quando falsa. Alternativa mais barata: `onDemo: () => {}` + remoção do cartão por CSS — porém menos explícita.
4. **Não confiar no `try/catch` único do `boot()`.** `extras.js:356–402` envolve todos os `addButton` num só bloco; se `addButton('bEstadio3d'…)` (removido no §1) ou qualquer módulo ausente lançar, **todos os botões seguintes** (`bPlanta`, `bComparador`, `bEditor`, `bReplayHost`, `bSinal`, `bCompetencias`, `bCiclo`, `bProducaoJogavel`, `bProducao`, `bCapa`) deixam de ser criados. Ao portar C9/C10, quebrar esse bloco em `try/catch` por botão (ou registrar apenas os módulos presentes).
5. **Catálogo simplificado é seguro.** `app.js:536–545` (`phaseCatalogTypes`) usa somente `REFERENCES`/`ALTERNATIVES` de `solutions.js` — ambos 2D. Manter esse hunk junto com C9, mesmo que A1–A8 (C11) não venham na mesma entrega: a filtragem simplesmente não ativa em fases não-guiadas. Os 4 botões estáticos de `.catlinks` (`bAcademy`, `bSandbox`, `bSos`, `bEncy`) **devem permanecer no DOM** até os QAs de navegação serem atualizados (`docs/entrega/migracao-navegacao.md`); escondê-los com `display:none` quebra a homologação.
6. **i18n da home.** Enquanto `HOME_COPY` estiver local, a home funciona isolada; para o PR oficial, mover as 42 chaves para `strings.js` (§6) e manter `tr()` com fallback por uma versão.

---

## 6. i18n — somente chaves novas necessárias e traduções

Main #37/#38 já entrega `src/i18n/i18n.js` + `strings.js` (336 chaves, `t(chave, vars)`, storage `onair-idioma-v1`). **Não recriar esse sistema.** As chaves abaixo são as que faltam para os PRs C9/C14; os textos já existem traduzidos em `home.js::HOME_COPY` (L76–223) e podem ser copiados literalmente.

| Chave | pt | en | es |
|---|---|---|---|
| `home.tagline` | Da primeira conexão ao vivo. | From the first connection to live. | De la primera conexión al directo. |
| `home.headline` | Sua próxima produção começa aqui. | Your next production starts here. | Tu próxima producción empieza aquí. |
| `home.creed` | Aprenda. Monte. Opere. Evolua. | Learn. Build. Operate. Evolve. | Aprende. Monta. Opera. Evoluciona. |
| `home.action.continue` | Continuar carreira | Continue career | Continuar carrera |
| `home.area.carreira.kicker` | 01 · Sua jornada | 01 · Your journey | 01 · Tu recorrido |
| `home.area.carreira.title` | Carreira | Career | Carrera |
| `home.area.carreira.desc` | Fases guiadas, competências e progressão do primeiro dia ao ar. | Guided phases, competencies and progress from day one to air. | Fases guiadas, competencias y progreso del primer día al directo. |
| `home.area.academia.kicker` | 02 · Aprenda | 02 · Learn | 02 · Aprende |
| `home.area.academia.title` | Academia | Academy | Academia |
| `home.area.academia.desc` | Exercícios curtos, slides, quizzes, plantão SOS e enciclopédia. | Short drills, slides, quizzes, SOS duty and the encyclopedia. | Ejercicios cortos, diapositivas, cuestionarios, SOS y enciclopedia. |
| `home.area.simuladores.kicker` | 03 · Opere | 03 · Operate | 03 · Opera |
| `home.area.simuladores.title` | Simuladores | Simulators | Simuladores |
| `home.area.simuladores.desc` | Corte, replay, GC, áudio, streaming, PTZ e direção nas sete estações. | Cut, replay, graphics, audio, streaming, PTZ and direction in seven stations. | Corte, repetición, gráficos, audio, streaming, PTZ y dirección en siete estaciones. |
| `home.area.produtora.kicker` | 04 · Gerencie | 04 · Manage | 04 · Gestiona |
| `home.area.produtora.title` | Produtora | Production company | Productora |
| `home.area.produtora.desc` | Contratos, agenda, equipe, patrimônio, estoque e finanças do evento. | Contracts, schedule, crew, assets, inventory and event finances. | Contratos, agenda, equipo, patrimonio, inventario y finanzas del evento. |
| `home.area.livre.kicker` | 05 · Experimente | 05 · Experiment | 05 · Experimenta |
| `home.area.livre.title` | Modo Livre | Free mode | Modo libre |
| `home.area.livre.desc` | Bancada aberta, editor de cenários, planta e presets sem mexer na carreira. | Open bench, scenario editor, floor plan and presets without touching your career. | Bancada abierta, editor de escenarios, planta y presets sin tocar tu carrera. |
| `home.area.open` | Abrir | Open | Abrir |
| `home.secondary.perfil` | Perfil | Profile | Perfil |
| `home.secondary.config` | Configurações | Settings | Configuración |
| `home.secondary.idioma` | Idioma | Language | Idioma |
| `home.secondary.ranking` | Rankings | Rankings | Clasificaciones |
| `home.secondary.ajuda` | Ajuda | Help | Ayuda |
| `home.goals.title` | Próximos objetivos | Next goals | Próximos objetivos |
| `home.goals.1` | Conclua uma fase guiada da carreira | Finish a guided career phase | Termina una fase guiada de carrera |
| `home.goals.2` | Faça um exercício curto na Academia | Do a short drill in the Academy | Haz un ejercicio corto en la Academia |
| `home.goals.3` | Leve uma montagem ao ar no Modo Livre | Take a free-mode build on air | Lleva una montura al aire en Modo libre |
| `home.goals.progress` | Fases concluídas: {n} | Phases completed: {n} | Fases completadas: {n} |
| `home.demo` | Demonstração | Demo | Demostración |
| `home.demo.title` | Veja o produto em ação | Watch the product in action | Mira el producto en acción |
| `home.demo.desc` | Monte uma transmissão esportiva completa, sem precisar criar carreira. | Build a complete sports broadcast without creating a career. | Monta una transmisión deportiva completa sin crear una carrera. |
| `home.demo.button` | Ver demonstração | Watch demo | Ver demostración |
| `home.demo.note` | Demonstração opcional: sem login, sem recompensa. Nada é salvo na sua carreira. | Optional demo: no sign-in, no reward. Nothing is saved to your career. | Demostración opcional: sin inicio de sesión, sin recompensa. Nada se guarda en tu carrera. |
| `home.metrics.label` | Números do OnAirSimulator | OnAirSimulator by the numbers | OnAirSimulator en números |
| `home.metric.phases` | fases | phases | fases |
| `home.metric.items` | itens | items | elementos |
| `home.metric.stations` | estações | stations | estaciones |
| `home.lang.label` | Escolher idioma | Choose language | Elegir idioma |
| `home.secondary.label` | Acessos secundários | Secondary access | Accesos secundarios |
| `home.areas.label` | Áreas principais | Main areas | Áreas principales |

**Total: 42 chaves**, todas com pt/en/es; nenhuma conflita com as 336 da main (interseção literal = 0). Reaproveitar, sem duplicar: `ui.actions.organize` (Organizar), `ui.nav.encyclopedia` (Enciclopédia), `ui.actions.briefing`, `ui.actions.close`, `lang.label`.

Se C1–C3 também internacionalizarem a barra da bancada, chaves **adicionais** (hoje literal em `index.html`): `bench.zoom.in/out/reset/fit/fitSelection`, `bench.harness`, `bench.filter.all/video/audio/rede/energia`, `bench.select.clear`, `bench.align.left/center/right`, `bench.distribute.x`, `bench.selection.count` (`{n}`) — traduções óbvias para "Aumentar/Reduzir zoom", "Enquadrar tudo/seleção", "Chicote", "Todos/Vídeo/Áudio/Rede/Energia", "Limpar/Esq/Centro/Dir/Distribuir", "{n} selecionado(s)". **Não** criar `bench.organize` (já existe `ui.actions.organize`).

---

## 7. Comandos de verificação

```bash
# raiz: D:/DRIVE/IA/antigravity/OnAir/OnAirSimulator
node --check src/ui/board-zoom.js
node --check src/ui/selection.js
node --check src/ui/board.js
node --check src/ui/route.js
node --check src/ui/home.js
node --check src/ui/context-tools.js
node --check src/ui/extras.js

# suíte completa (Node 18+)
npm test

# testes direcionados por frente
node --test tests/board.test.mjs tests/selection.test.mjs tests/route.test.mjs
node --test tests/signal-monitor.test.mjs tests/timer.test.mjs tests/encyclopedia.test.mjs
node --test tests/context-tools.test.mjs tests/i18n-contract.test.mjs tests/i18n.test.mjs
node --test tests/academy.test.mjs tests/sos.test.mjs tests/sandbox.test.mjs
node --test tests/assessments.test.mjs tests/certifications.test.mjs tests/intro-quiz.test.mjs

# QAs de navegador (servidor local em homologacao/server.port ou QA_PORT)
python tests/e2e/qa_board_zoom.py
python tests/e2e/qa_board.py
python tests/e2e/qa_acessibilidade.py
python tests/e2e/qa_responsividade.py
python tests/e2e/qa_inspector.py
python tests/e2e/qa_encyclopedia.py
python tests/e2e/qa_monitor.py
python tests/e2e/qa_timer_lang.py
python tests/e2e/qa_records.py
python tests/e2e/qa_formacao.py
python tests/e2e/qa_academy.py
python tests/e2e/qa_sos.py
python tests/e2e/qa_sandbox.py
python tests/e2e/qa_context_tools.py
python tests/e2e/qa_home_ia.py
python tests/e2e/qa_navegacao_a1.py

# garantia de que nenhum PR reintroduziu 3D
grep -R "scene3d\|studio3d\|stadium3d\|scene-state\|studio-layout\|sports-3d-adapter" src/ui src/data | grep -v -E "scene3d\.js|studio3d\.js|stadium3d\.js|studio-layout\.js|sports-3d-adapter\.js"
git diff --check
```

O último `grep` deve retornar vazio para os arquivos dos PRs C1–C14 (as únicas ocorrências legítimas ficam dentro dos próprios arquivos 3D, que não são portados).

---

## 8. Evidência empírica desta auditoria

- `node --test` dos 14 arquivos de teste listados em §7 (board, selection, route, signal-monitor, timer, encyclopedia, context-tools, i18n-contract, academy, sos, sandbox, assessments, certifications, intro-quiz): **141/141 passaram, 0 falhas, 0 skip** (1,59 s).
- `git show origin/main:src/ui/route.js` confirma `routeCables`/`roundedPath` na main; `board-zoom.js`, `selection.js`, `board.js`, `home.js`, `inspector.js`, `context-tools.js`, `tokens.css` **não existem** na main.
- `git ls-remote origin refs/heads/main` = `8523b0b`; PR #35 = `fix/painel-direito`, não zoom/pan.
- Leitura de `docs/auditoria/technical-audit.md` (A08/C13: dois sistemas i18n, 0 chaves em comum), `docs/contratos/i18n-unificacao.md`, `docs/entrega/ia-nova.md`, `docs/entrega/migracao-navegacao.md`, `docs/entrega/ferramentas-contextuais.md` e `docs/auditoria/navegacao.md`.
- Nenhum checkout/commit/push; nenhum arquivo de código alterado.
