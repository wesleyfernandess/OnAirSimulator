# Auditoria A — desmembramento do PR #30 em PRs pequenos

**Escopo:** somente leitura de código/Git/GitHub. Nenhum checkout, commit, push, merge, criação/fechamento de PR, alteração de branch ou worktree foi feito por este agente. O único arquivo escrito é este relatório.

**Repo:** `D:\DRIVE\IA\antigravity\OnAir\OnAirSimulator` · `origin = https://github.com/wesleyfernandess/OnAirSimulator.git`

**Data da auditoria:** 2026-12-06. **Estado volátil:** branches e HEAD mudaram *durante* a auditoria por outros agentes/sessões; todos os estados observados estão registrados abaixo com o comando que os produziu. Para decisões, use os OIDs (nomes de branch podem mudar).

---

## 1. Estado real

### 1.1 Refs observadas

| Item | OID / valor | Evidência |
|---|---|---|
| `origin/main` (ponta real da main) | `8523b0bd4af7b0808474dd9f73b0ec959ae40ba4` = *Merge PR #38* | `git rev-parse origin/main`; `git log --first-parent --oneline a0fd8cf..origin/main` |
| `main` local | `a0fd8cf15bea7ad76dcc67777ead146f9eac7670`, **behind 15** | `git branch -vv` |
| PR #30 `headRefOid` (GitHub) | `cc6ffe5215d85bbf2f2d9cd7f84658b225374aa4` | `gh pr view 30 --json headRefOid,...` (`updatedAt 2026-12-06T13:02:43Z`) |
| PR #30 `baseRefOid` (GitHub) | `a0fd8cf15bea7ad76dcc67777ead146f9eac7670` — **base obsoleta** (a main andou 15 commits) | idem |
| PR #33 `headRefOid` | `debdcff5c9e1bcba20a711b3434a01442a152655` | `gh pr view 33 --json headRefOid,...` |
| PR #33 `baseRefOid` | `ae9ca8c776815ecb051d42db3ea15e51a829fa74` — commit **dentro** da história do PR #30, não da main | idem; `git merge-base --is-ancestor ae9ca8c HEAD` → `0` |
| `origin/eddy/homologacao-expansao` | `cc6ffe5` (igual ao head do PR #30) | `git rev-parse origin/eddy/homologacao-expansao` |
| HEAD local no início da auditoria | `cc6ffe5` em `eddy/homologacao-expansao` (sincronizada) | `git rev-parse HEAD`; `git status --short --branch` |
| HEAD local no fim da auditoria | `ecf17a2a876e421b7541a89388c52952179c1306` (`evidence: capturas finais da suite de QA da reorganizacao`), **não enviado** ao GitHub | `git rev-parse HEAD`; `git branch -vv` |
| Branch checkoutado no fim | `eddy/lab-3d-v2` @ `ecf17a2` (criada por outra sessão); `eddy/homologacao-expansao` também @ `ecf17a2`, `ahead 1` de `origin/...` | `git status --short --branch`; `git branch -a -vv` |

**Consequência prática:** o PR #30 no GitHub contém **143 commits** (`git rev-list --count a0fd8cf..cc6ffe5`). O intervalo local `origin/main..HEAD` contém **144 commits** porque inclui o commit de evidência `ecf17a2`, ainda não pushed. Todo comparison "PR #30" abaixo usa `cc6ffe5` quando necessário; onde se diz `HEAD`, o commit extra é apenas de PNGs de evidência.

### 1.2 PRs

| PR | Estado | Base ← Head | Commits | Arquivos (GitHub) | Mergeability | Evidência |
|---|---|---|---:|---:|---|---|
| **#30** | `OPEN` | `main@a0fd8cf` ← `eddy/homologacao-expansao@cc6ffe5` | 143 | 616 · +164.704 / −431 | `CONFLICTING` / `DIRTY` | `gh pr view 30` |
| **#33** | `OPEN` | `eddy/homologacao-expansao@ae9ca8c` ← `eddy/simulacao-replay@debdcff` | 12 | 85 · +6.478 / −24 | `UNKNOWN` / `UNKNOWN` | `gh pr view 33` |
| #31 | `MERGED` 2026-12-05T18:05Z | `main@a0fd8cf` ← `feat/eddy-1-catalogo@67079a8` | 1 | — | — | `gh pr list --state all` |
| #34 | `MERGED` 18:55Z | `main@85009f7` ← `feat/eddy-2-motor@10ba060` | 2 | — | — | idem |
| #35 | `MERGED` 19:10Z | `main@c14c508` ← `fix/painel-direito@3d17757` | 1 | — | — | idem |
| #36 | `MERGED` 20:02Z | `main@bcb286e` ← `feat/eddy-3-fases-f5-f7@c9ce830` | 3 (inclui merge `b5f49a5`) | — | — | idem |
| #37 | `MERGED` 19:59Z | `main@f935d50` ← `feat/i18n-interface@64536d8` | 1 | — | — | idem |
| #38 | `MERGED` 20:40Z | `main@e8646d1` ← `feat/i18n-conteudo@28097fa` | 1 | — | — | idem |
| #27, #29 | `CLOSED` sem merge | — | — | — | — | idem |

`gh pr checks 30` e `gh pr checks 33` → **no checks reported**. O corpo do PR #30 já traz o aviso: *"Esta branch permanece como laboratório de homologação. O merge integral não é recomendado… ambiente 3D experimental excluído… tag `preservacao-laboratorio-3d-cc6ffe5`"*. A tag existe e aponta para `cc6ffe5` (`git show-ref --tags`).

**Risco especial do PR #33:** embora o GitHub reporte +6.478/−24 (diff contra o baseOid `ae9ca8c`), `git diff --stat ae9ca8c debdcff` mostra **284 arquivos, +8.905 / −46.399**: 101 exclusões, 101 modificações e 82 adições. Ou seja, o head do #33 **remove** grande parte do conteúdo do PR #30; não é um patch aditivo stacked.

### 1.3 Issues abertas

`gh issue list --state open --limit 100 --json number,title,labels,url` → **9 abertas**:

| # | Título | Labels |
|---:|---|---|
| 2 | v0.2 · Visual da bancada: zonas, portas em abas, cabos retos e ícones | `v0.2`, `interface` |
| 4 | v0.4 · Ensaio com imprevistos: sinal estável, distância de cabo e redundância | `v0.4`, `motor` |
| 5 | v0.5 · Aba Operação: ir ao ar cortando o que você montou | `v0.5`, `integração` |
| 10 | Tradução do jogo (pt · en · es) com seletor de idioma | `interface`, `tradução` |
| 12 | Cronômetro de tempo de montagem | `interface`, `game design` |
| 16 | Economia da produtora: equipamento próprio x locado, custos de operação e fechamento do evento | `v0.3`, `game design` |
| 17 | Dia do evento: tempo comprimido com perguntas, pedidos e imprevistos | `v0.4`, `game design` |
| 22 | [Equipamento] | — |
| 23 | Acabamento da bancada: organizar fiação e posição dos equipamentos | — |

Issues **#20, #26 e #28 são `CLOSED`** (`gh issue view 20/26/28 --json state`) embora o corpo do PR #30 as cite como "validadas". Não reabrir por consequência deste relatório.

### 1.4 Branches e worktrees

Locais (`git branch -a -vv`, estado final):

```
eddy/homologacao-expansao   ecf17a2 [origin/...: ahead 1]
eddy/lab-3d-v2              ecf17a2   (checkoutada)
eddy/simulacao-replay       debdcff (em outro worktree) [origin/...]
feat/expansao-catalogo-fases a1bfbaa [origin/...]
main                        a0fd8cf [origin/main: behind 15]
```

Remotas: `origin/HEAD`, `docs/dominio`, `docs/readme-trilingue`, `eddy/homologacao-expansao`, `eddy/simulacao-replay`, `feat/bancada-arrastar-cabos`, `feat/cartas-de-ajuda`, `feat/eddy-1-catalogo`, `feat/eddy-2-motor`, `feat/eddy-3-fases-f5-f7`, `feat/expansao-catalogo-fases`, `feat/fase2-podcast`, `feat/fase4-culto-completo`, `feat/i18n-conteudo`, `feat/i18n-interface`, `feat/icones`, `feat/marca`, `feat/orcamento`, `feat/paineis-recolhiveis`, `feat/voz-diretor`, `fix/botao-catalogo`, `fix/painel-direito`, `main`.

Worktrees (`git worktree list --porcelain`):

| Worktree | HEAD | Branch |
|---|---|---|
| `D:/DRIVE/IA/antigravity/OnAir/OnAirSimulator` | `ecf17a2` | `refs/heads/eddy/lab-3d-v2` |
| `D:/DRIVE/IA/antigravity/OnAir/onair-simulacao-replay` | `debdcff` | `refs/heads/eddy/simulacao-replay` |

Durante a leitura também existiram, na árvore de trabalho, 63 PNGs de `homologacao/evidencias/` modificados e arquivos `docs/entrega/pr-split-*.md` / `superprompt-lab-3d.md` untracked, produzidos por sessões paralelas. Nada disso foi tocado por este agente.

---

## 2. Commits de `origin/main..HEAD` agrupados por funcionalidade

Base: `git log --format='@@%h|%s' --name-only origin/main..HEAD` → **144 commits**. A classificação é pelo **assunto do commit**; commits com assunto misto estão marcados com **†** e **não devem ser portados inteiros** — portar por arquivo.

Legenda das unidades: **C** conteúdo · **F** formação · **U** UI · **M** motor · **D** modos · **P** planejamento · **R** produtora · **O** operação · **S** segurança · **N** online · **I** i18n (transversal) · **X** 3D/replay interno (fora) · **Q** QA/docs/portal/checkpoint.

| Unidade | # | Commits (`%h`) | Arquivos de código/dados tocados (representativos; lista completa via comando G-2) |
|---|---:|---|---|
| **C — conteúdo** | 28 | `ff7b46d† ab16750 61c57e2 7e9a2b6 aa269ea e21daaa cc345d6 e4d7228 664bc7b 12bc986 93d871f aa09913 bdda6e0 1eae926 495b815 fac7783 4fe1bb5 d59e29b b70f367 eeb088a a1bfbaa ddb1d98 9ed78c9 86d4e2e 97a16c9 b069ccf 761b0ec bfd8946` | `src/data/{equipment.js,equipment-art.js,equipment-extra-a.js,equipment-extra-b.js,equipment-extra-c.js,taxonomy.js,roles.js,briefings.js,campaign2.js,campaign3.js,career.js,intro.js,operator.js,solutions.js,sports.js,unlocks.js}`, `src/ui/{app.js,icons.js,tokens.css}`, `assets/icons/index.json`, `assets/covers/*.webp` (62), `assets/icons/gerado/*.webp`, `supabase/functions/_shared/data/*`, `tests/{catalog,catalog-icons,campaign2,campaign3,career}.test.mjs` |
| **F — formação** | 6 | `e8837c3 f3cfaaa 5331fac 3231bd2 01f077f b3fb68c` | `src/data/{academy.js,certifications.js,sos.js}`, `src/ui/{academy.js,encyclopedia.js,inspector.js,records.js,slides.js,quiz-ui.js,assessments.js,app.js}`, `tests/{academy,certifications,intro-quiz,assessments}.test.mjs`, `tests/e2e/qa_{academy,formacao,certificacoes,inspector,records}.py` |
| **U — UI** | 4 | `ecf17a2 80951f9 54c4e03† 166b012†` | `index.html`, `src/ui/{home.js,home.css,app.js,extras.js}`, `tests/e2e/qa_{home,home_integrado,lote1}.py` |
| **M — motor** | 4 | `cf56acb c21fffa 349485c b2422ce` | `src/engine/graph.js`, `src/data/{equipment.js,ports.js,rehearsal.js,roles.js,taxonomy.js}`, `src/ui/{rehearsal-panel.js,selection.js}`, `supabase/functions/_shared/engine/graph.js`, `tests/{engine-ptz,audio-pro,rehearsal,selection,motor-expansion,catalog}.test.mjs` |
| **D — modos** | 8 | `18dc049 b2db53a 8e3fd10 89e5a77 184867b 3b8f076 edaf612 f0a5270` | `src/data/{sandbox.js,sos.js,briefings.js}`, `src/ui/{sandbox.js,sos.js,app.js,icons.js}`, `src/engine/graph.js`, `index.html`, `tests/{sandbox,sos}.test.mjs`, `tests/e2e/qa_{sandbox,sos,tutorial,lote1}.py` |
| **P — planejamento** | 5 | `b742350 eb5e2a3 4a23b7d† 26e8f47 139d082` | `src/ui/{plan.js,editor.js,comparator.js,encyclopedia.js,extras.js,app.js}`, `src/data/{contracts.js,logistics.js,organizations.js,presets.js,venues.js,scenario-schema.js,event-cycle.js,production-flow.js,training.js,sports-adapter.js}`, `src/integrations/*` (4), `operacao/fontes.{html,css,js}`, `tests/{planning,editor,event-cycle,integrations,integration-fixes}.test.mjs`, `tests/e2e/qa_{planejamento,editor,integracao,integracoes}.py` |
| **R — produtora** | 5 | `d5fa20f 711fd58 88a3feb bb51143 ae4006c` | `src/data/{finance.js,events.js,timer.js}`, `src/ui/{day-panel.js,shop.js,finance-ui.js,extras.js,app.js}`, `operacao/{index.html,operacao.js}`, `tests/{finance,events,timer,shop,day-panel}.test.mjs`, `tests/e2e/qa_{finance,day_shop}.py` |
| **O — operação** | 9 | `3c60e3a f25b361 75d5958 1cadab1 ae9ca8c d40bbe3 7567eb7 e54f9c2† ed11376†` | `operacao/{index.html,operacao.js,operacao-core.js,operacao.css}`, `src/ui/{operation-stations.js,signal-monitor.js/css,production.js,production-play.js,perf.js,extras.js,app.js}`, `src/data/{operator.js,production-session.js,production-flow.js}`, `simulador-corte/index.html`, `tests/{operation,operation-stations,signal-monitor,perf,production-play}.test.mjs`, `tests/e2e/qa_{operacao,estacoes,corte,monitor,producao_jogavel}.py` |
| **S — segurança** | 6 | `3c98f32 345dd93† cbc081f c8c6ce7 d561c50 58fb986†` | `index.html` (CSP), `supabase/migrations/{0005_rewards_serialization.sql,0006_competitive_integrity.sql}`, `supabase/tests/security*.sql/mjs` (8), `src/data/{saves.js,sports-engine-bridge.js}`, `src/services/rankings.js`, `tests/{security-integrity,security-local,supabase-security,engine-integrity,engine-internal,engine-redundancy,saves-integration}.test.mjs`, `tests/e2e/qa_{leaks,30min}.py` |
| **N — online** | 4 | `eda57bc 195ff6f 6051510 785610d` | `src/config/{supabase.js,supabase-boot.js}`, `src/services/{auth,client,progress,rankings,storage,sync}.js`, `src/ui/online.js`, `supabase/**` (migrations 0001–0004, functions, templates, tests), `.github/workflows/pages-supabase.yml`, `docs/online/*`, `tools/online/*`, `tests/{services,supabase,supabase-boot,supabase-rewards,edge-engine}.test.mjs` |
| **I — i18n** | 9 | `52d4436 b6eeaae 5bf3898† f6bd51c 140b98d 9834d4f 51d5e7a 3437114† 85aa14b†` | `src/i18n/{index.js,strings.js,pt.js,en.js,es.js,aliases.js,phases-pt.js,phases-en.js,phases-es.js,requirements-en.js,requirements-es.js,equipment-en.js,equipment-es.js}`, `src/ui/lang-ui.js`, `src/data/{briefings,equipment,ports,taxonomy,solutions,saves}.js`, `src/ui/app.js`, `tests/i18n*.test.mjs`, `tests/e2e/qa_timer_lang.py` |
| **X — 3D/replay interno (fora)** | 5 | `cc6ffe5 ceed3a8 37938cd 8eef1ac b90481f` | `src/ui/{scene3d.js,stadium3d.js/css,studio3d.js/css,context-tools.js/css,board-zoom.js,home.js/css,extras.js,app.js}`, `src/data/{scene-state.js,sports-3d-adapter.js,studio-layout.js}`, `tests/{scene-state,sports-3d-adapter,studio3d,context-tools}.test.mjs`, `tests/e2e/qa_{scene3d,stadium3d,studio3d,navegacao_a1,context_tools}.py`, `docs/{auditoria/avaliacao-3d.md,entrega/estadio-3d.md,entrega/estudio-3d.md}` |
| **Q — QA/docs/portal** | 51 | `73136e9 15347ec c7cf792 af18990 f500764 96444b7† 4374147 8fd9bcc 9d0f3fa ea9feff 118d145 6d403d6 8f6e803 2cbb001 d74ee25 35b27fa 1896175 39eecff f87caf7 feb5975 72e21cd daf3a3c 2cb7f13 cfee0c5 09a73f9 9faf2fc 48363f7 29d24a5 e92058a 3a189ae 9c6d7f7 0c0d12b ccc36cb 2b00782 9ffc33c b98aaca 273c933 e9d3185 439620e f2b4fca efe398b 26460f7 db27f79 1bbaecc 24ae731 12310e8 da04a3d b0e3320 ed1ead1 ca842a2 3192bc3` | `homologacao/{checkpoint.json,data.json,backlog.json,qa-results.json,issues.json}`, `homologacao/evidencias/*.png`, `RELATORIO-FINAL.md`, `docs/entrega/{MATRIZ-ENTREGA,MATRIZ-GLOBAL,PR-UNICO}.md`, `docs/planejamento/*`, `tools/{autonomy,homologacao}/*`, `tests/e2e/qa_{portal,board}.py` |

**Arquivos mais re-tocados** (número de commits em `origin/main..HEAD` que os citam): `homologacao/checkpoint.json` 52, `homologacao/data.json` 36, `RELATORIO-FINAL.md` 30, `index.html` 22, `src/ui/app.js` 21, `src/data/briefings.js` 14, `src/data/solutions.js` 14, `src/ui/extras.js` 13, `src/data/equipment.js` 13, `src/engine/graph.js` 8. Estes são "arquivos de acumulação": nunca devem ser copiados inteiros de um commit final para a main.

---

## 3. O que JÁ está na main (PRs #31/#34/#35/#36/#37/#38) — não reenviar

Comandos: `git diff --name-status <baseRefOid> <headRefOid>` para cada PR (valores do `gh pr list`).

| PR | Commits | Arquivos já mesclados na main |
|---|---|---|
| **#31** Catálogo do Eddy 1/10 | `67079a8` | `CLAUDE.md`, `docs/contratos/{integracao-eddy,rede-ndi-dante}.md`, `index.html`, `src/data/{equipment.js,ports.js,roles.js,taxonomy.js}`, `src/engine/graph.js`, `src/ui/{app.js,icons.js}`, `tests/catalog.test.mjs`, `tests/e2e/qa_v02_{fase4,fases}.py`, `tests/e2e/qa_v03.py`, `tests/engine.test.mjs` |
| **#34** Dificuldades do Eddy 2/10 | `80f7062`, `10ba060` | `CLAUDE.md`, `docs/contratos/{integracao-eddy,rede-ndi-dante}.md`, `index.html`, `src/data/briefings.js`, `src/engine/graph.js`, `src/ui/app.js`, `tests/engine.test.mjs`, `tests/motor-expansion.test.mjs` |
| **#35** Painel direito | `3d17757` | `index.html`, `src/ui/app.js`, `tests/e2e/qa_v02_fase4.py` |
| **#36** Fases F5/F6/F7 3/10 | `1370253`, `b5f49a5` (merge), `c9ce830` | `CLAUDE.md`, `docs/contratos/integracao-eddy.md`, `src/data/{briefings.js,equipment.js,solutions.js}`, `src/engine/graph.js`, `src/i18n/strings.js`, `tests/engine.test.mjs`, `tests/fases-f5-f7.test.mjs`, `tests/e2e/qa_v02_fases_f5_f7.py` |
| **#37** Idiomas 1/2 | `64536d8` | `.github/ISSUE_TEMPLATE/traducao.yml`, `README{,.en,.es}.md`, `docs/contratos/{i18n,i18n-vocabulario}.md`, `index.html`, `simulador-corte/index.html`, `src/i18n/{i18n.js,strings.js}`, `src/ui/{app.js,icons.js}`, `tests/i18n.test.mjs` |
| **#38** Idiomas 2/2 | `28097fa` | `docs/contratos/i18n-vocabulario.md`, `src/data/{briefings.js,equipment.js,ports.js,taxonomy.js}`, `src/i18n/i18n.js`, `src/ui/{app.js,engmsg.js}`, `tests/{catalog,i18n,fases-f5-f7,fases-i18n}.test.mjs`, `tests/e2e/qa_v02_fase4.py`, `tests/engine.test.mjs` |

**Itens que existem na main e NÃO existem no head do PR #30** (`git diff --diff-filter=D --name-only origin/main cc6ffe5`) — 8 arquivos que um "copiar tudo" apagaria:

```
.github/ISSUE_TEMPLATE/traducao.yml
docs/contratos/integracao-eddy.md
docs/contratos/rede-ndi-dante.md
src/i18n/i18n.js
src/ui/engmsg.js
tests/e2e/qa_v02_fases_f5_f7.py
tests/fases-f5-f7.test.mjs
tests/fases-i18n.test.mjs
```

**Regra de ouro para o desmembramento:** todo PR novo deve nascer de `origin/main@8523b0b`, não da branch do PR #30. Diferenciar "adição exclusiva" de "reversão da main" com `git diff --name-status origin/main HEAD` (A=590, M=29, D=8) — os 8 `D` são reversões, não funcionalidades.

---

## 4. O que é exclusivo do PR #30, por unidade candidata

Critério: arquivo com status `A` em `git diff --name-status origin/main HEAD` (590 arquivos) ou `M` com comportamento ausente na main (29 arquivos). Distribuição por pasta: `homologacao` 138, `tests` 133, `src` 129, `assets` 62, `docs` 53, `supabase` 49, `tools` 22, `integracao-replay` 15, `operacao` 10, resto 6.

| Unidade candidata | Conteúdo exclusivo (arquivos-chave) | Situação em relação à main |
|---|---|---|
| **Conteúdo** | `src/data/{campaign2..campaign7.js, solutions-campaign4..solutions-campaign7.js, certifications.js, covers.js, equipment-art.js, equipment-extra-{a,b,c}.js, organizations.js, venues.js, logistics.js, crew.js, unlocks.js}`, `assets/covers/*.webp` (62), `assets/icons/gerado/*.webp`, `docs/planejamento/{carreira-inicial,catalogo-taxonomia,master-requirements}.*` | Novo. **Shared:** `equipment.js`, `briefings.js`, `solutions.js`, `taxonomy.js`, `roles.js`, `ports.js`, `icons.js` — a main já tem versões próprias (PRs #31/#36/#38). |
| **Formação** | `src/data/{academy.js,intro.js,slides.js,quiz.js,assessments.js,certifications.js}`, `src/ui/{academy.js,slides.js,quiz-ui.js,assessments.js}`, `tests/{academy,intro-quiz,assessments,certifications}.test.mjs`, `tests/e2e/qa_{formacao,competencias}.py` | Novo. Depende de conteúdo (IDs de equipamento/fase) e do motor. |
| **UI** | `src/ui/{home.js,home.css,extras.js,board-zoom.js,context-tools.js/css,tokens.css,inspector.js,records.js,lang-ui.js}`, `src/ui/selection.js`, `src/ui/perf.js`, `src/ui/finance-ui.js` | Novo, exceto `index.html`/`app.js`/`route.js`/`icons.js` que são **compartilhados**. `extras.js` puxa módulos 3D — ver §7. |
| **Motor** | `src/data/{rehearsal.js,saves.js,scenario-schema.js,scene-state.js}`, `src/ui/{rehearsal-panel.js,selection.js}`, `tests/{engine-advanced,engine-internal,engine-integrity,engine-redundancy,engine-routing,edge-engine,rehearsal,selection,saves-integration}.test.mjs` | Motor *base* já na main; estas são extensões. `src/engine/graph.js` é compartilhado e divergente (§6). |
| **Modos** | `src/data/{sandbox.js,sos.js}`, `src/ui/{sandbox.js,sos.js}`, `tests/{sandbox,sos}.test.mjs`, `tests/e2e/qa_{sandbox,sos}.py`, UI de dificuldade em `index.html`/`app.js`/`briefings.js` | Sandbox/SOS/ Academia são novos; **dificuldade JÁ está na main** via PR #34 — não reenviar (`f0a5270`, `edaf612`, `18dc049` são retrabalhos locais). |
| **Planejamento** | `src/ui/{plan.js,editor.js,comparator.js}`, `src/data/{contracts.js,logistics.js,organizations.js,presets.js,venues.js,scenario-schema.js,production-flow.js}`, `src/integrations/{adapters,controllers,gateway-contract,session-bus}.js`, `tests/{planning,editor,integrations,integration-fixes}.test.mjs`, `docs/planejamento/editor-contrato.md` | Novo. `src/ui/extras.js` é o mount point, mas traz 3D junto. |
| **Produtora** | `src/data/{finance.js,events.js,event-cycle.js,timer.js}`, `src/ui/{day-panel.js,shop.js,finance-ui.js,timer-ui.js,event-cycle.js}`, `tests/{finance,events,timer,management,shop,day-panel}.test.mjs`, `tests/e2e/qa_{finance,day_shop,gestao}.py` | Novo. Issue #16/#17/#12 ainda abertas; nada disso foi mesclado. |
| **Operação** | `operacao/{index.html,operacao.js,operacao-core.js,operacao.css,estacoes.html/css/js,fontes.html/css/js}` (10), `src/ui/{operation-stations.js,signal-monitor.js/css,production.js,production-flow.js,production-play.js}`, `src/data/{operator.js,production-session.js}`, `tests/{operation,operation-stations,signal-monitor,production-flow,production-play}.test.mjs` | Novo. `simulador-corte/index.html` é compartilhado (PR #37). Replay host depende de `sports-adapter.js` → frente do PR #33 (§5/§7). |
| **Segurança** | `supabase/migrations/{0005_rewards_serialization.sql,0006_competitive_integrity.sql}`, `supabase/tests/{security.sql,security-0006*.sql/mjs}`, `src/data/saves.js`, `tests/{security-integrity,security-local,supabase-security,saves-integration}.test.mjs`, `docs/online/{security,rewards}.md`, `docs/auditoria/seguranca-local.md`, CSP em `index.html` | Novo. `supabase-config.js` é versionado com `window.ONAIR_SUPABASE = null` — sem credenciais (`git show HEAD:supabase-config.js`); não publicar chaves. |
| **Online** | `src/services/{auth,client,progress,rankings,storage,sync}.js`, `src/config/{supabase.js,supabase-boot.js}`, `src/ui/online.js`, `supabase/**` (migrations 0001–0004, functions `_shared`, `start-run`, `submit-run`, templates), `.github/workflows/pages-supabase.yml`, `tools/online/*`, `docs/online/*`, `tests/supabase*.test.mjs` | Novo. PR não declara projeto Supabase hospedado nem SMTP; modo visitante é o padrão. |

**Fora das 10 unidades (transversal / laboratório):** i18n próprio do PR #30 (`src/i18n/index.js`, `pt/en/es.js`, `phases-*`, `requirements-*`, `aliases.js`, `strings.js`) colide com o contrato `i18n.js + engmsg.js` da main (§6/§8); 3D/replay interno (§7); QA/portal/checkpoint (não são produto).

---

## 5. Grafo de dependências entre unidades

```mermaid
graph LR
  C[Conteúdo] --> M[Motor]
  M --> F[Formação]
  M --> D[Modos]
  M --> P[Planejamento]
  M --> R[Produtora]
  M --> O[Operação]
  C --> F
  C --> R
  C --> O
  F --> U[UI]
  D --> U
  P --> U
  R --> U
  O --> U
  M --> S[Segurança]
  C --> S
  S --> N[Online]
  M --> N
  N -.->|bundle do motor / hashes| S
  O -->|replay host via sports-adapter| X[3D/Replay interno — FORA]
  X -->|mesma partida, PR #33 não mesclado| PR33[PR #33]
  I[i18n] -.transversal.-> U
  I -.transversal.-> C
```

| Aresta | Evidência (comando / arquivo) |
|---|---|
| Conteúdo → Motor | `src/engine/graph.js` consome `PORTS`/`EQUIPMENT`; PR #31 e #34/36 alteraram `graph.js` junto com `equipment.js`/`ports.js`/`briefings.js` (`git diff --name-status 85009f7 10ba060`) |
| Motor → Formação/Modos/Planejamento/Produtora/Operação | `git show HEAD:src/ui/app.js` importa `evaluate/canConnect/findProblem/...` de `../engine/graph.js` **e** `academy.js`, `sandbox.js`, `sos.js`, `shop.js`, `finance-ui.js`, `plan`/`extras` indiretamente |
| Conteúdo → Formação | `tests/briefings` (commit `86d4e2e`) garante que todo `role` exigido existe no catálogo; `src/data/slides.js`/`quiz.js` referenciam equipamentos |
| Motor + Conteúdo → Segurança/Online | `supabase/functions/_shared/data/*` é cópia de `src/data/*`; `_shared/engine/graph.js` é cópia do motor; migration `0006` valida `catalog_hash`/`phases_hash` |
| Segurança → Online | `supabase/functions/submit-run/index.ts` + `supabase/tests/security-0006-*.sql/mjs` testam anti-cheat com dois clientes |
| Operação → Replay interno | `src/ui/replay-host.js` importa de `../data/sports-adapter.js`; `sports-adapter.js`/`sports-engine-bridge.js` apontam para a frente externa do PR #33; `src/ui/extras.js` importa `mountReplayHost`, `mountScene3d`, `mountStadium3d`, `mountStudio3d` |
| Replay interno → PR #33 | `src/data/sports-engine-bridge.js` importa 14 módulos de `../../integracao-replay/src/...` e declara `SOURCE_PR_URL = .../pull/33`, `SOURCE_COMMIT = 'debdcff'` |
| i18n → todo | `src/ui/app.js` (PR #30) chama `initLanguage`, `loadLanguage`, `t()/tx()`; a main chama `t/tn/tx/applyI18n` de `../i18n/i18n.js` — dois contratos incompatíveis |

**Ordem sugerida pelo grafo (decisão, não executada):** Conteúdo base → Motor → (Formação | Modos | Planejamento | Produtora | Operação) → UI de montagem → Segurança → Online. Replay/3D ficam de fora; i18n deve ser **adaptado ao contrato da main**, não portado como unidade.

---

## 6. Arquivos compartilhados com a main e riscos de copiá-los inteiros

Contagens exatas: `(git show HEAD:<f>).Count` vs `(git show origin/main:<f>).Count`; diffs: `git diff --numstat origin/main HEAD -- <f>`. Atenção: `git diff origin/main...HEAD` (3 pontos) usa a base `a0fd8cf` e mostra `src/i18n/strings.js` como "arquivo novo"; o conflito real só aparece no diff de **2 pontos** (`157` adições / `379` remoções).

| Arquivo | main | PR #30 | `numstat` main←PR30 | PRs da main que o tocaram | Risco de copiar inteiro |
|---|---:|---:|---|---|---|
| `index.html` | 486 linhas | 689 | +342 / −139 | #31, #34, #35, #37 | Apaga o ajuste de painel direito (#35) e o seletor/i18n (#37); injeta CSP com hash inline, `tokens.css`, `bOnline`, `bDiff`, `catQ`, `boardBar` e links para módulos 3D. |
| `src/ui/app.js` | 1.188 | 2.113 | +1.437 / −512 | #31, #34, #35, #37, #38 | A branch troca `../i18n/i18n.js` + `engmsg.js` por `../i18n/index.js`, `lang-ui.js` e ~30 imports novos; copiar inteiro quebra o contrato i18n da main e deleta `engmsg.js`. |
| `src/ui/extras.js` | inexistente | 419 | +419 / −0 | nenhum | Não é "compartilhado", mas é o mount point: importa `replay-host.js`, `scene3d.js`, `stadium3d.js`, `studio3d.js` — copiá-lo traz o laboratório 3D e o adaptador do PR #33. |
| `src/data/briefings.js` | 610 | 791 | +641 / −460 | #34, #36, #37, #38 | F5/F6/F7 da main (#36) e traduções (#38) divergem das 60 fases da branch; copiar inteiro é reversão. |
| `src/data/equipment.js` | 790 | 493 | +395 / −692 | #31, #36, #38 | A branch é **297 linhas menor**; copiar apaga catálogo/taxonomia/i18n já mesclados. |
| `src/data/solutions.js` | 267 | 2.282 | +2.050 / −35 | #36 | Adição maciça de referências/alternativas das campanhas 4–7; portar por arquivo é viável, mas exige `campaign4..7.js` e `briefings.js` compatíveis. |
| `src/engine/graph.js` | 412 | 1.282 | +964 / −94 | #31, #34, #36 | A branch reescreve contrato de dificuldade/crosspoint/PoE; copiar inteiro pode regredir #34/#36 e o bundle `_shared/engine/graph.js`. |
| `src/i18n/strings.js` | 380 | 158 | +157 / −379 | #36, #37, #38 | Dois dicionários diferentes com o mesmo caminho; copiar remove 379 linhas de chaves da main e ainda exige apagar `i18n.js`/`engmsg.js` (que a branch não tem). |
| `src/data/ports.js` | 166 | 44 | +36 / −158 | #31, #38 | A branch tem menos portas; copiar regrediria 26 tipos para o subconjunto local. |
| `src/data/taxonomy.js` | 400 | 353 | +136 / −183 | #31, #38 | Mesmo risco: departamentos/categorias da main seriam sobrescritos. |
| `src/data/roles.js` | 75 | 77 | +2 / −0 | #31, #38 | Apenas 2 linhas diferentes — bom candidato a patch cirúrgico, não a substituição. |
| `src/ui/icons.js` | — | — | +18 / −9 | #31, #37 | Conflito de mapeamento de ícones; revisar por chave. |
| `src/ui/route.js` | — | — | +104 / −6 | nenhum na main | Refactor de rota de cabos com 104 linhas novas; portar com testes `board.test.mjs`. |

**Recomendação transversal:** em nenhum PR de split usar `git checkout <branch> -- <arquivo>` para estes caminhos. Usar patch por trecho (`git diff ... | git apply`), preservando as linhas da main, e rodar `npm test` + os QAs correspondentes antes de cada PR.

---

## 7. Arquivos internos/3D que devem ficar FORA dos PRs

Confirmados na árvore (`git ls-tree -r --name-only HEAD`) e nos imports (`grep -R`). O corpo do PR #30 e a tag `preservacao-laboratorio-3d-cc6ffe5` confirmam que são laboratório experimental, excluído do desmembramento.

| Grupo | Arquivos (quantidade) | Por que fora |
|---|---|---|
| Cópia local do motor do PR #33 | `integracao-replay/**` — 15 arquivos: `MANIFEST.md`, `src/{audio/synth.js,cameras/{cameras,renderer}.js,core/{constants,rng}.js,events/event-bus.js,production/{audio,graphics,streaming,switcher}.js,recording/ring-buffer.js,replay/replay-engine.js,training/levels.js,world/match.js}` | É a frente do PR #33 copiada para dentro do PR #30; os 14 módulos paralelos em `simulador-replay/src/` têm **hashes de blob diferentes** (ver §8). |
| Ponte/adaptadores | `src/data/{sports-engine-bridge.js,sports-adapter.js,sports-3d-adapter.js,scene-state.js,studio-layout.js}`, `src/ui/{sports-demo.js,replay-host.js,replay-host.css}` | `sports-engine-bridge.js` importa `../../integracao-replay/src/...`; `stadium3d.js` importa `sports-3d-adapter.js` + `FIELD` de `integracao-replay`; `extras.js` importa `replay-host.js` e os 3 módulos 3D. |
| Renderizadores 3D | `src/ui/{scene3d.js,stadium3d.js,stadium3d.css,studio3d.js,studio3d.css,board-zoom.js,context-tools.js,context-tools.css}` | Fundação WebGL2 experimental; `docs/auditoria/avaliacao-3d.md` os classifica como avaliação. |
| Documentação 3D/replay | `docs/auditoria/avaliacao-3d.md`, `docs/entrega/{estadio-3d,estudio-3d,integracao-replay-local}.md`, `docs/contratos/replay-integracao.md`, `docs/entrega/ferramentas-contextuais.md`, `docs/entrega/migracao-navegacao.md`, `docs/entrega/ia-nova.md` | Descrevem o laboratório, não o produto. |
| Evidências 3D/replay | `homologacao/evidencias/{scene3d-*.png (3),stadium3d-*.png (4),studio3d-*.png (5),replay-audit.md,sports-engine-demo-desktop.png,sports-engine-demo-mobile-390.png,sports-f17.png,sports-fases.png}` | captures de homologação local. |
| Testes 3D/replay | `tests/{scene-state,sports-3d-adapter,studio3d,replay-host,sports-engine-bridge}.test.mjs`, `tests/e2e/qa_{scene3d,stadium3d,studio3d,replay_host,sports_engine}.py` | Dependem dos módulos acima; não rodam sem eles. |

**Atenção ao montar os PRs pequenos:** `src/ui/extras.js`, `index.html` e `src/ui/app.js` *referenciam* esses módulos. Ao portar UI/Operação/Planejamento, remover/adaptar os imports de 3D e o `mountReplayHost` — caso contrário, o PR "pequeno" passa a depender de arquivos que ficaram de fora.

---

## 8. Matrizes de duplicação

### 8.1 Funcionalidades repetidas em commits e/ou PRs

| Funcionalidade | PR #30 — evidência | Já na main — evidência | Arquivos em conflito | Classificação |
|---|---|---|---|---|
| Catálogo/taxonomia/equipamentos | 13 commits tocam `equipment.js`; `bfd8946, 12bc986, 349485c, b70f367, 495b815, e54f9c2, aa269ea, 61c57e2` | PR #31 (`67079a8`), #36 (`1370253`), #38 (`28097fa`) | `equipment.js`, `ports.js`, `taxonomy.js`, `roles.js`, `icons.js`, `tests/catalog.test.mjs` | **Duplicação total** — não reenviar a base; levar só extensões exclusivas. |
| Fases/briefings/soluções | 14 commits em `briefings.js`, 14 em `solutions.js` (`664bc7b, e54f9c2, f6bd51c, cbc081f, 58fb986, 5bf3898…`) | PR #36 (F5–F7), #38 (tradução) | `briefings.js`, `solutions.js`, `graph.js`, `tests/fases-f5-f7.test.mjs` | **Duplicação parcial** — 61 fases locais vs 7 fases oficiais. |
| Dificuldades | `f0a5270, edaf612, 18dc049, 3b8f076` | PR #34 (`80f7062`) já mesclou Fácil/Normal/Profissional | `briefings.js`, `graph.js`, `app.js`, `index.html`, `tests/motor-expansion.test.mjs` | **Já na main** — descartar commits locais. |
| i18n | `51d5e7a, 85aa14b, 3437114, 5bf3898, b6eeaae, 52d4436, 140b98d, 9834d4f, f6bd51c` (9) | PR #37 + #38 | `src/i18n/{strings.js,i18n.js,index.js}`, `src/ui/{app.js,engmsg.js,lang-ui.js}`, `tests/i18n*.test.mjs` | **Dois contratos** — adaptar, nunca substituir. A branch apaga `i18n.js`/`engmsg.js`. |
| Replay/Sports Engine | `4a23b7d` (host/integrações), `345dd93` (cópia `integracao-replay`), `3c60e3a`, `96444b7`, `f25b361` | PR #33 (`3befe73..debdcff`, 12 commits), **não mesclado** | `integracao-replay/**` vs `simulador-replay/**`, `sports-engine-bridge.js`, `replay-host.js`, `docs/contratos/replay-integracao.md` | **Duplicação entre PRs** — manter fora do split. |
| SOS/Academia/Sandbox | `b3fb68c, 01f077f, 184867b, 89e5a77, 8e3fd10, b2db53a, 5331fac` (7) | nenhuma mesclada; apenas dificuldade (#34) se sobrepõe | `src/data/{academy,sos,sandbox}.js`, `src/ui/{academy,sos,sandbox}.js`, `index.html`, `app.js` | **Exclusivo** — pode virar 2 PRs (modos + formação). |
| Operação/fontes/corte | `7567eb7, 09a73f9, d40bbe3, 4a23b7d, 345dd93, 75d5958, 1cadab1, ae9ca8c, 3c60e3a, f25b361, 96444b7` (11) | PR #33 tem `simulador-replay/producao.html` com switcher/GC/áudio/streaming | `operacao/**`, `src/ui/operation-stations.js`, `src/ui/production*.js`, `simulador-corte/index.html` | **Duplicação conceitual com #33**; implementações diferentes. |
| Online/Supabase | `785610d, 195ff6f, eda57bc, 6051510, 345dd93, b6eeaae` (6) | nenhuma mesclada | `src/services/*`, `supabase/**`, `index.html`, `app.js` | **Exclusivo**, mas depende de motor + segurança. |
| Segurança/anti-cheat | `cbc081f, c8c6ce7, 345dd93, 3c98f32, d561c50, 58fb986` (6) | nenhuma mesclada | `graph.js` (duplicado em `supabase/functions/_shared/engine/graph.js`), migrations 0005/0006, `tests/security*` | **Duplicação interna** (cópia do motor para o bundle); mudança em um exige sincronizar o outro. |
| QA/portal/checkpoint | 51 commits; `checkpoint.json` tocado 52×, `data.json` 36×, `RELATORIO-FINAL.md` 30× | nenhum | `homologacao/*`, `docs/entrega/*` | **Ruído de homologação** — não é unidade de PR. |

### 8.2 Duplicação física do replay (prova por hash de blob)

Comando: `git rev-parse HEAD:integracao-replay/<p> debdcff:simulador-replay/<p>` para cada caminho `p`. **Nenhum dos 14 módulos paralelos é idêntico:**

| Módulo | PR #30 (`integracao-replay`) | PR #33 (`simulador-replay`) |
|---|---|---|
| `src/core/constants.js` | `c9dbfca2` | `55201d00` |
| `src/core/rng.js` | `343d0b63` | `59362bbc` |
| `src/events/event-bus.js` | `cbd69d6b` | `89603d09` |
| `src/world/match.js` | `59ea4583` | `dbf4b4ff` |
| `src/replay/replay-engine.js` | `06014c9b` | `23253d9b` |
| `src/recording/ring-buffer.js` | `66b06362` | `6e559c46` |
| `src/cameras/cameras.js` | `15925d83` | `1c4b90b5` |
| `src/cameras/renderer.js` | `858d659a` | `18ab1be2` |
| `src/production/{switcher,graphics,audio,streaming}.js` | `b30b4c8c / 9e9b596d / a0b93f0f / 7e91f70a` | `44b79990 / 3b064c54 / 6ba09be3 / 57a9b685` |
| `src/training/levels.js` | `e323c8bc` | `37071243` |
| `src/audio/synth.js` | `c1e1930e` | `dbcb5016` |

Conclusão com evidência: o PR #30 contém uma **cópia divergente, não sincronizada**, da frente do PR #33. Qualquer PR de split que inclua `integracao-replay/**` ou `sports-engine-bridge.js` reintroduz essa divergência.

---

## 9. Comandos reproduzíveis

PowerShell, executados na raiz do repo. Substituir `HEAD` por `cc6ffe5` para reproduzir exatamente o estado do PR #30 no GitHub.

```powershell
# 1. Estado
git rev-parse HEAD origin/main main origin/eddy/homologacao-expansao origin/eddy/simulacao-replay
git branch -a -vv
git worktree list --porcelain
git status --short --branch
git tag -l

# 2. PRs e issues
gh pr list --state all --limit 100 --json number,title,state,headRefName,baseRefName,headRefOid,baseRefOid,additions,deletions,changedFiles,mergedAt,url
gh pr view 30 --json headRefOid,baseRefOid,state,mergeable,mergeStateStatus,updatedAt,body
gh pr view 33 --json headRefOid,baseRefOid,state,mergeable,mergeStateStatus,updatedAt,body
gh pr checks 30
gh pr checks 33
gh issue list --state open --limit 100 --json number,title,labels,url
gh issue view 20 --json state
gh issue view 26 --json state
gh issue view 28 --json state

# 3. Histórico e escopo do PR #30
git log --first-parent --oneline a0fd8cf..origin/main
git rev-list --count a0fd8cf..cc6ffe5          # 143
git rev-list --count origin/main..HEAD         # 144 (inclui ecf17a2, unpushed)
git log --oneline origin/main..HEAD
git diff --name-status origin/main...cc6ffe5   # 3 pontos: diff do PR contra a base
git diff --name-status origin/main HEAD        # 2 pontos: conflito real com a main
git diff --name-only --diff-filter=A origin/main HEAD
git diff --name-only --diff-filter=M origin/main HEAD
git diff --name-only --diff-filter=D origin/main HEAD

# 4. PR #33
git log --format='%h %ad %s' --date=short ae9ca8c..debdcff
git diff --stat ae9ca8c debdcff
git diff --name-status ae9ca8c debdcff | Group-Object { $_.Substring(0,1) }

# 5. PRs já mesclados
git log --format='%h %s' a0fd8cf..67079a8
git log --format='%h %s' 85009f7..10ba060
git log --format='%h %s' c14c508..3d17757
git log --format='%h %s' bcb286e..c9ce830
git log --format='%h %s' f935d50..64536d8
git log --format='%h %s' e8646d1..28097fa

# 6. Arquivos compartilhados (números e linhas exatas)
git diff --numstat origin/main HEAD -- index.html src/ui/app.js src/ui/extras.js `
  src/data/briefings.js src/data/equipment.js src/data/solutions.js `
  src/engine/graph.js src/i18n/strings.js src/data/ports.js `
  src/data/taxonomy.js src/data/roles.js src/ui/icons.js src/ui/route.js
@('index.html','src/ui/app.js','src/data/equipment.js','src/engine/graph.js','src/i18n/strings.js') | ForEach-Object {
  '{0}: HEAD={1} main={2}' -f $_,(git show HEAD:$_).Count,(git show origin/main:$_).Count
}

# 7. Árvore/imports internos e 3D
git ls-tree -r --name-only HEAD | Select-String 'integracao-replay|scene3d|stadium3d|studio3d|sports-3d|sports-engine-bridge|replay-host'
git show HEAD:src/ui/extras.js | Select-Object -First 30
git show HEAD:src/data/sports-engine-bridge.js | Select-Object -First 32
git show HEAD:src/ui/stadium3d.js | Select-String '^import'
git show HEAD:src/data/sports-3d-adapter.js | Select-String '^import'

# 8. Prova da duplicação do replay
@('src/core/constants.js','src/core/rng.js','src/world/match.js','src/replay/replay-engine.js') | ForEach-Object {
  '{0} pr30={1} pr33={2}' -f $_,`
    (git rev-parse HEAD:integracao-replay/$_).Substring(0,8),`
    (git rev-parse debdcff:simulador-replay/$_).Substring(0,8)
}

# 9. Agrupar commits por funcionalidade (mesmo critério da §2)
$log = git log --format='@@%h|%s' --name-only origin/main..HEAD
# parsear linhas @@ -> hash/assunto; linhas seguintes -> arquivos; agrupar por regex do assunto
```

---

## 10. Encerramento

- Nenhum PR foi aberto, editado, mesclado ou fechado.
- Nenhum branch, worktree, checkout, commit ou push foi realizado por este agente; os movimentos de HEAD/branch observados foram feitos por sessões paralelas e estão documentados em §1.
- O único arquivo escrito é `docs/entrega/pr-split-audit.md`.
- **Conclusão operacional:** o PR #30 não pode ser "reapresentado" como um só PR — ele conflita com a main (`CONFLICTING`) e contém 8 arquivos que apagariam entregas já mescladas. O desmembramento deve nascer de `origin/main@8523b0b`, por unidade, com os arquivos compartilhados tratados por patch cirúrgico (§6) e o laboratório 3D/replay mantido fora (§7). O PR #33 é uma frente **substitutiva**, não aditiva (284 arquivos, −46.399 linhas contra seu próprio base) e deve ser decidida separadamente.
