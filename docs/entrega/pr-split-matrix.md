# Matriz de desmembramento do PR #30

Base: `main@8523b0b`. Laboratório preservado: `eddy/lab-3d-v2` / tag `preservacao-laboratorio-3d-cc6ffe5`. Nenhum merge, deploy ou push na main.

## Auditorias consolidadas

- `pr-split-audit.md` — Git, PRs, issues, 144 commits, grafo de dependências, 8 arquivos que o head do #30 apagaria da main.
- `pr-split-content.md` — 253 itens novos, 44 fases novas, 43/44 compatíveis com a main; C31 depende de portas novas.
- `pr-split-ui.md` — 14 candidatos UI/formação, 42 chaves `home.*` pt/en/es, imports 3D a limpar.
- `pr-split-operation.md` — PR #33 como unidade coerente; ponte `/2` elegível; 12 candidatos 2D.
- `pr-split-security.md` — CSP e saves como PRs normais; Supabase indivisível em Draft; licenças de assets exigem decisão.
- `assets-visual.md` — 420 itens com arte, 68 grupos de reutilização; 61 capas 1280×720.

## PRs já publicados

| PR | Branch base | SHA publicado | Árvore testada | Escopo | Testes | Dependências |
|---|---|---|---|---|---|---|
| #39 | `main@8523b0b` | `a5516f1` | `463524a` | Zoom/pan da bancada, fit e atalhos | 162/162 Node; 15/15 QA | nenhuma |
| #40 | `main@8523b0b` | `ce8db3a` | `68c895e` | Migração de saves v1→v3 no bootstrap | 165/165 Node | nenhuma |
| #41 | `main@8523b0b` | `51454f9` | `a69cb0a` | PoE/phantom fora de sinal de programa | 163/163 Node | nenhuma |
| #42 | `main@8523b0b` | `29981e7` | `b79b3f5` | Foco em modais, Escape, alvos 44px | 162/162 Node; 6/6 QA | nenhuma |
| #43 | `main@8523b0b` | `043f59a` | `1fc9aa3` | Inspector técnico 2D com traduções oficiais | 162/162 Node; 5/5 QA | nenhuma |
| #44 | `main@8523b0b` | `35f1eeb` | `da95aab` | Cronômetro e recorde local por fase | 162/162 Node; 4/4 QA | nenhuma |
| #45 | `main@8523b0b` | `f9cc647` | `15d9154` | Seleção múltipla, alinhamento e snap | 162/162 Node; 5/5 QA | nenhuma |
| #46 | `main@8523b0b` | `673c2a6` | `2387403` | Dobras, chicote e etiquetas visuais de cabos | 162/162 Node; 6/6 QA | nenhuma |
| #47 | `main@8523b0b` | `c074c6c` | `8f56ebd` | Rastreador de sinal até a internet | 162/162 Node; 5/5 QA | nenhuma |
| #48 | `main@8523b0b` | `ba0e62c` | — | Sandbox 2D isolado | ver PR | nenhuma |
| #49 | `main@8523b0b` | `4e56a78` | `0520a7e` | Cronômetro v2 compatível com saves | 162/162 Node; 4/4 QA | substitui #44 |
| #50 | `main@8523b0b` | `b5f09ab` | `921c392` | Encaixes físicos + consistência do motor | 165/165 Node; 5/5 QA | integrar com #43 |
| #51 | `main@8523b0b` | `27d0013` | `6acf60c` | Guias magnéticas e snap inteligente | 171/171 Node; 9/9 QA | nenhuma |
| #52 | `main@8523b0b` | `9bb3b03` | `cdc735c` | Barra contextual, alinhamento e organização | 169/169 Node; 9/9 QA | reaproveita #45 |
| #53 | `main@8523b0b` | `27baaaf` | `2799241` | Agrupamento, grupos recolhíveis e undo/redo | 171/171 Node; 12/12 QA | nenhuma |
| #54 | `main@8523b0b` | `010c7c1` | `fadb51f` | Academia: 20 exercícios guiados e progresso local | 168/168 Node; 12/12 QA | nenhuma |
| #55 | `main@8523b0b` | `e297990` | `986b245` | Plantão SOS: 20 chamados de diagnóstico | 169/169 Node; 11/11 QA | nenhuma |
| #56 | `main@8523b0b` | `2a14b1b` | `ff416f1` | Ponto único de acesso à formação | 162/162 Node; 6/6 + 8/8 QA | nenhuma |
| #57 | `main@8523b0b` | `63bedad` | `43a826d` | Tutorial A1–A8 com instrutor contextual | 167/167 Node; 10/10 QA | registro no hub |
| #58 | `main@8523b0b` | `83e433b` | `c9c4ac4` | Catálogo: switch PoE, PTZ NDI e decoder | 165/165 Node; 5/5 QA | recupera exercício da Academia |
| #59 | `main@8523b0b` | `2a5d3ce` | `0b49522` | Sports Engine 2D e Instant Replay | 176/176 Node; 4/4 QA | extração limpa do #33 |
| #60 | `main@8523b0b` | `836fcc6` | `f9fe794` | Slides didáticos e quizzes com explicação | 171/171 Node; 17/17 + 19/19 QA | registro no hub |
| #61 | `main@8523b0b` | `b57b726` | `2e0126a` | Integração tutorial A1–A8 à nova carreira | 164/164 Node; 8/8 QA | usa #57 |
| #62 | `main@8523b0b` | `c8e16fe` | `38b19e4` | Catálogo: família Áudio (52 equipamentos) | 165/165 Node; 6/6 QA | sem dependência de slots |
| #63 | `main@8523b0b` | `211589c` | `fa5003b` | Catálogo: lote restante (198 equipamentos) | 168/168 Node; 18/18 QA | inclui taxonomia; dmx já é CONTROL |
| #64 | `main@8523b0b` | `5fb978b` | `ba70737` | Formação B1–B2 com i18n e hub | 167/167 Node; 9/9 + 10/10 QA | opcional #56/#61 |
| #65 | `main@8523b0b` | `6a827da` | `587a4c1` | Campanha F8–F10 | 167/167 + 259/259 Node; 12/12 QA | módulos autônomos |
| #66 | `main@8523b0b` | `8802583` | `47ef26f` | Sessão operacional e estações | 168/168 + 265/265 Node; 7/7 QA | sem Sports Engine/Replay |
| #67 | `main@8523b0b` | `ca5a74f` | `f6e4edc` | Motor: semântica PoE | 168/168 + 271/271 Node; 5/5 + 6/6 QA | contrato puro |
| #72 | `#65` | `a6fbbfc` | `—` | Campanha F11–F13 | 169/169; 7/7 QA | empilhado em #65 |
| #77 | `main@8523b0b` | `21d7a40` | — | Browser sources (mock local) | 180/180; 17/17 QA | #66 + #70 |
| #82 | `main@8523b0b` | `3306503` | — | Campanha c19-c21 (módulo isolado) | 173/173; 13/13 QA | Draft |
| #87 | `main@8523b0b` | `caebc39` | — | technical-planning (módulo isolado) | 172/172; 10/10 QA | Draft |
| #92 | `main@8523b0b` | `6e90978` | — | ONLINE-DRAFT | 197/197; QA 21/21; DRAFT | Draft |
| #95 | `main@8523b0b` | `52e28f6` | — | SEGURANCA-DADOS | 214/214; 2 QAs | substitui #70, #74 |
| #94 | `main@8523b0b` | `be331af` | — | BANCADA-ORG | 178/178; 3 QAs | substitui #45, #51, #52 |
| #93 | `main@8523b0b` | `b3380b4` | — | CATALOGO-CONSOLIDADO | 174/174; 5 QAs | substitui #58, #62, #63 |
| #91 | `main@8523b0b` | `7e5412d` | — | PROD-CYCLE | 175/175; QA 14/14 | funcional |
| #90 | `main@8523b0b` | `e6d8221` | — | PROD-COMPANY | 172/172; QA 11/11 | funcional |
| #89 | `main@8523b0b` | `98ef54d` | — | PLANNING-UI | 180/180; QA 34/34 | funcional |
| #88 | `main@8523b0b` | `47225ab` | — | CAMP-INTEGRADA | 302/302; 580/580; QA integrada | funcional |
| #86 | `main@8523b0b` | `1eeca56` | — | c31 (módulo isolado) | 173/173; 31/31 QA | Draft |
| #85 | `main@8523b0b` | `395354d` | — | c28-c30 (módulo isolado) | 173/173; 13/13 QA | Draft |
| #84 | `main@8523b0b` | `d2e3d61` | — | c25-c27 (módulo isolado) | 173/173; 13/13 QA | Draft |
| #83 | `main@8523b0b` | `74b4598` | — | c22-c24 (módulo isolado) | 173/173; 13/13 QA | Draft |
| #81 | `main@8523b0b` | `f622227` | — | Campanha c16-c18 (módulo isolado) | 172/172; 36/36 QA | Draft |
| #80 | `main@8523b0b` | `632c318` | — | Campanha c13-c15 (módulo isolado) | 173/173; 15/15 QA | Draft |
| #79 | `main@8523b0b` | `22cfb27` | — | Campanha c10-c12 (módulo isolado) | 174/174; 12/12 QA | Draft |
| #78 | `main@8523b0b` | `ab9ce89` | — | Campanha c7-c9 (módulo isolado) | 172/172; 4/4 QA | Draft |
| #76 | `#75` | `c2d9147` | — | Campanha C4–C6 | 173/173; 25/25 QA | empilhado em #75 |
| #75 | `#73` | `b98f6b4` | — | Campanha C1–C3 | 168/168; 44/44 QA | empilhado em #73 |
| #74 | `main@8523b0b` | `7f930ee` | — | Integridade de saves | 183/183; 5/5 QA | injeção do #70 |
| #73 | `#72` | `7dd773d` | — | Campanha F14–F16 | 181/181; 8/8 QA | empilhado em #72 |
| #71 | `main@8523b0b` | `01b0223` | `—` | Estação de replay | 173/173; 4/4 QA | usa #59 + #66 |
| #70 | `main@8523b0b` | `33bcebc` | `—` | Validação de entradas adversariais | 193/193; 6/6 QA | sem DOM |
| #69 | `main@8523b0b` | `30660e6` | `—` | Extensão de slots do catálogo | 169/169; 6/6 QA | injeção do #50 |
| #68 | `main@8523b0b` | `2015d2b` | `—` | Carreira e certificações internas | 170/170; 6/6 QA | sem launcher |

Todos os SHAs publicados foram testados materializando a árvore exata do commit em diretório temporário, sem worktree adicional e sem alterar o laboratório 3D. Nenhum diff contém arquivo 3D, `homologacao/`, `tools/autonomy/`, ZIP ou evidência interna.

## Unidades elegíveis ainda não publicadas

| ID | Unidade | Estado | Dependência / observação |
|---|---|---|---|
| U03b | Seleção múltipla, alinhar, distribuir, snap | READY_TO_EXTRACT | shared `app.js`, `route.js`; portar em camadas |
| U03c | Chicote, dobras, organizar, filtro de cabos | READY_TO_EXTRACT | conflito real com `route.js` da main |
| U04 | Inspector técnico 2D | READY_TO_EXTRACT | precisa de ponto de acesso contextual |
| U05 | Enciclopédia 2D | READY_TO_EXTRACT | precisa de ponto de acesso contextual |
| U06 | Cronômetro e recordes | READY_TO_EXTRACT | depende de saves (#40) |
| U07 | Academia | READY_TO_EXTRACT | hunks profundos em `app.js` |
| U08 | SOS | READY_TO_EXTRACT | idem |
| U09 | Sandbox | READY_TO_EXTRACT | idem |
| U10–U11 | Validação de importação/XSS | DRAFT | depende de editor/organizações ausentes na main |
| U12–U17 | Catálogo e fases | NEEDS_FIX | 253 itens/44 fases; só C31 depende de portas novas |
| U18–U20 | Tutorial, slides, quizzes, carreira | READY/DRAFT | carreira depende de avaliações |
| U21–U24 | Motor avançado | DRAFT | crosspoint, redundância, distância, perfis |
| U25–U28 | Planta 2D, visita, presets, comparador, ciclo | READY/DRAFT | ciclo depende de produção |
| U29 | Produtora | DRAFT | agrupar mínimo necessário |
| U30–U33 | Operação e produção jogável | DRAFT | production-session exige bridge injetável |
| U34 | Integrações externas | DRAFT | mocks/gateway contratual |
| U35 | Supabase/online | DRAFT | **bloqueio técnico**: view da `0002` sem `mode/difficulty/version` quebra PK da `0006` |

## Exclusões

- **3D**: `scene3d.js`, `studio3d.*`, `stadium3d.*`, `scene-state.js`, `studio-layout.js`, `sports-3d-adapter.js`, QAs/testes/docs correspondentes, botões e mapas `ambiente3d`/`estudio3d`.
- **Internos**: `tools/autonomy/`, `homologacao/`, `RELATORIO-FINAL.md`, checkpoints, backlogs, evidências, ZIPs, logs, `.env`.
- **Já na main**: PRs #31/#34/#35/#36/#37/#38; não reenviar. `esc()`/XSS básico já existe.

## Atenção especial

1. **PR #30 é índice, não pacote**: base obsoleta `a0fd8cf`, `CONFLICTING/DIRTY`; o head apagaria 8 arquivos oficiais. Não recomendar merge integral.
2. **PR #33**: 284 arquivos, +8.905/−46.399 contra sua base; não é aditivo. Preservar como unidade; não duplicar. Não replicar `supabase/functions/_shared`.
3. **Licenças**: vozes ElevenLabs e 4 categorias de ícones são de plano gratuito com uso não comercial. Requer decisão do Wesley antes de portar `assets/**`.
4. **CSP da homologação** bloqueia o `import()` dinâmico do SDK Supabase via CDN; se CSP for portada sozinha, ajustar `src/services/client.js` ou manter carregamento local.
5. **i18n**: usar somente `src/i18n/i18n.js`/`strings.js` da main; aliases internos são aceitáveis, segundo sistema concorrente não.

## Ordem recomendada de revisão

1. #39, #40, #41, #42 (independentes, já publicados).
2. Seleção/alinhamento/snap; depois chicote/dobras; inspector; enciclopédia; cronômetro.
3. Academia, SOS, Sandbox, tutorial/slides/quizzes.
4. Fases e catálogo compatíveis com o motor oficial.
5. Motor avançado e planejamento (com dependências explícitas).
6. Operação, Sports Engine/replay e produção integrada (Draft quando depender do #33).
7. Online/Supabase (Draft único, após corrigir a view da `0002`).

