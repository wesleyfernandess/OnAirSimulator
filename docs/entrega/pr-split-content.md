# Split de PRs — Conteúdo e Motor (Agente B)

Data: 2026-12-06. Repositório: `D:/DRIVE/IA/antigravity/OnAir/OnAirSimulator`.
Comparação: `origin/main` (base do PR #31 + i18n até #38) × `eddy/homologacao-expansao` (HEAD `cc6ffe5`).
Auditoria **somente leitura**: nenhum checkout/commit/push; nenhuma edição além deste arquivo.

## 0. Regras deste split

- **Elegível** = dados ES puros (`src/data`), motor puro (`src/engine/graph.js`) e testes Node. Nenhuma alteração de UI, 3D, Supabase ou navegação — essas frentes pertencem aos agentes A/C/D.
- **Não reenviar** = tudo que `origin/main` já possui (§1). O diff `origin/main..HEAD` é misleading: as branches divergiram em `a0fd8cf`; por isso a checagem foi feita por **IDs/exportações**, não por `git apply` do diff inteiro.
- **Contrato antes de conteúdo** (CLAUDE.md): portas/roles e correções do motor vêm antes de catálogo e fases.
- **i18n**: a main guarda textos inline `{pt,en,es}`; a homologação migrou para mapas externos (`src/i18n/*`). Portar arquivo por cópia **regrediria** os idiomas. Cada PR abaixo deve preservar o formato da main.
- **Fases não precisam do motor grande**: as 44 fases novas usam somente os 10 checks que a main já avalia (`reach`, `count`, `perRole`, `fed`, `via`, `shows`, `through`, `monitor`, `budget`, `allActive`). Nenhuma usa `channel`, `cableLength` ou `redundancy`. A única exceção é C31 (porta `ctrl` + PoE/altReq).

---

## 1. O que JÁ está na main — não reenviar

Verificado por importação direta dos módulos de `origin/main` (extraídos em temp via `git archive`, sem checkout):

| Artefato | Estado em `origin/main` | Evidência |
|---|---|---|
| Catálogo | **168 IDs** (162 selecionáveis + 6 fixos: `local-tomada`, `local-tomada-palco`, `local-tomada-remota`, `local-internet`, `local-mesa-pa`, `local-telao`) | `EQUIPMENT.length === 168` |
| Portas | **24 tipos** com rótulos `{pt,en,es}`; `UTILITY`, `CONTROL`, `carriesProgram`; `PHYSICAL_CABLES` **sem** `ndi`/`dante` (são fluxos, não cabos) | `src/data/ports.js` |
| Roles | **66 roles documentados** — exatamente o mesmo conjunto da homologação; nenhum role novo é necessário | `Object.keys(ROLES).length === 66` |
| Fases | **F1–F7** (`f1-forum` … `f7-webinar`), com `DIFFICULTIES`, `UPCOMING`, `minLevel` e `venue` | `BRIEFINGS.length === 7` |
| Motor | `carriesProgram` (programa ≠ controle/utilitário), `TRANSPARENT_ROLES`, `reachedBypass` + check `bypass`, `applyDifficulty`, `savedDifficulty`, `findProblem` com sinal/verba, `budget` com `fixed` | `src/engine/graph.js` |
| Testes | `engine.test.mjs` (84), `catalog.test.mjs`, `motor-expansion.test.mjs` (6), `route.test.mjs` (7), `fases-f5-f7.test.mjs` (20), `fases-i18n.test.mjs` (5), `i18n.test.mjs` (13) + QAs v0.2/v0.3 | `git ls-tree origin/main tests` |

**Armadilha específica:** `reachedBypass`/`bypass` existe na **main e não existe na homologação**. Sobrescrever `graph.js` com a versão da homologação apaga uma correção já mergeada. O mesmo vale para os rótulos i18n de `ports.js` e para os textos inline de `equipment.js`/`briefings.js`.

---

## 2. Catálogo — 168 (main) × 420 (homologação)

Aritmética exata: `168 (main) − 1 (local-tomada-remota, removido na homologação) + 253 novos = 420`.
A homologação tem 5 fixos (a main tem 6) e 415 selecionáveis.

### 2.1 Famílias novas por departamento (253 IDs)

| Departamento | Qtd. | Famílias / exemplos de IDs |
|---|---:|---|
| Vídeo | 101 | câmeras 4K/cinema/broadcast/PTZ/POV/IP/box (`cam-4k-fixa`, `cam-cinema-6k`, `cam-ptz-30x`, `cam-ip-4k`); lentes e baterias; switchers/gravadores/servidores de replay/GC/playback/teleprompter; conversores (fibra, NDI, USB-C); distribuidores/matrizes; monitores/projetores/telas/painéis LED/captura |
| Áudio | 52 | microfones (dinâmico, condensador, lapela, headset, shotgun, púlpito); receptores sem fio; mesas analógicas/digitais; interfaces; processadores; stageboxes analógicos/digitais; splitters; DI; caixas/subs/amplificadores; gravadores; IFB, in-ear, fone broadcast |
| Suporte e equipe | 38 | tripés/pedestais/monopes/gimbals/sliders/gruas; suportes; racks/cases; truss/praticáveis; mesa de regie/carrinho |
| Rede | 18 | switches (5–20 portas, PoE), roteadores Wi-Fi 6/failover, modems 5G/fibra, encoders/decoders, access point, conversor fibra-PoE |
| Energia | 14 | réguas, extensões, nobreaks 1–6 kVA, geradores, carregador de pilhas, fonte 12 V |
| Iluminação | 24 | softboxes, painéis/par LED, moving heads, fresnel, barras, controladores/splitters/repetidores/dimmers DMX, acessórios |
| Computadores | 6 | workstation, mini-PC playback, pc corte compacto, servidor de gravação, SSD externo |

Arquivos: `src/data/equipment-extra-a.js` (85), `-b.js` (84), `-c.js` (84), `equipment-art.js`, `taxonomy.js`, `equipment.js` (integração + `CONTRACT_PATCHES`).

### 2.2 Dependências de portas/roles que a main não tem

- **Nenhum role novo.** Os 66 roles da homologação são idênticos aos da main; todos os 253 itens e as 44 fases usam apenas roles documentados na main.
- **Somente 2 itens novos exigem portas novas** (`ctrl`, `phantom`) **e** suporte a `altReq` no motor:
  - `cam-ptz-ndi` — patch em `equipment.js`: `out-sdi×2`, `out-hdmi`, `out-ndi`, `in-ac`, `in-poe`, `in-ctrl`, `altReq:[['in-ac-1','in-poe-1']]`.
  - `mic-condensador-palco` — `out-xlr`, `in-phantom`, `altReq:[['in-phantom-1']]`.
- **4 itens que já existem na main ganham portas na homologação** (não são IDs novos, mas mudam contrato): `interface` e `mesa-som` (+`out-phantom×2`), `switcher-sdi` (+`out-ctrl-1`), `ifb-rx` (+`in-intercom-1`; `intercom` já existe na main).
- `ports.js` da homologação também define `POWER = {poe, phantom}` e remove `carriesProgram('poe')` (achado B07). Na main, `poe` **é tratado como programa** — sem essa correção, a referência de C31 cria um caminho de sinal falso pelo cabo de alimentação PoE.
- **Não reenviar** `local-tomada-remota` (existe na main, foi removido na homologação) e não substituir os rótulos i18n inline por strings simples.

---

## 3. Fases — F8–F20 e C1–C31 (44 novas)

`origin/main` termina em `f7-webinar`. Homologação: `BRIEFINGS` = F1–F20 + `campaign2..7` = C1–C31.

- **F8–F20 (13):** `f8-camara`, `f9-telejornal`, `f10-debate`, `f11-formatura`, `f12-leilao`, `f13-casamento`, `f14-entrevista`, `f15-podcast-4`, `f16-congresso`, `f17-volei`, `f18-basquete`, `f19-futebol`, `f20-kart`.
- **C1–C31 (31):** `c1-esports`, `c2-aula-magna`, `c3-feira-negocios`, `c4-show-acustico`, `c5-podcast-plateia`, `c6-treinamento-encoder`, `c7-telejornal-gc`, `c8-festival-led`, `c9-movel-esportiva`, `c10-externa-4g`, `c11-formatura-telao`, `c12-podcast-ifb`, `c13-documentario-campo`, `c14-cozinha-ao-vivo`, `c15-arena-esports-2`, `c16-congresso-hibrido`, `c17-casamento-externo`, `c18-comedia-clube`, `c19-telemedicina`, `c20-aula-remota`, `c21-leilao-arte`, `c22-desfile-moda`, `c23-feira-agro`, `c24-culto-natal`, `c25-final-campeonato`, `c26-festival-inverno`, `c27-opera-legendas`, `c28-apuracao-eleitoral`, `c29-formatura-militar`, `c30-final-esportiva`, `c31-estudio-ptz-remoto`.

### 3.1 Agrupamento por contrato

| Lote temático | Fases | Referências usam equipamento novo? |
|---|---|---|
| Câmara / Telejornal / Debate / TV | F8, F9, F10, C7, C28 | Não — apenas IDs já presentes na main |
| Formatura / Leilão / Casamento | F11, F12, F13, C11, C17, C21, C29 | Não |
| Entrevista / Podcast / Congresso / áudio | F14, F15, F16, C5, C12, C13, C16, C19 | Não |
| Esportes | F17, F18, F19, F20, C1, C9, C15, C25, C30 | Não |
| Escola / varejo / externa / cultura | C2, C3, C4, C6, C8, C10, C14, C18, C22, C23, C24, C26, C27 | Não |
| PTZ / NDI / redundância | C31 | **Sim:** `cam-ptz-ndi`, `switch-rede-poe-8`, `conv-ndi-hdmi`, `switch-rede-12`; cabo `ctrl` na referência e na alternativa |

Todas as 44 referências e alternativas passam na homologação (`npm test` 906/906 + 1 skip). As fases com `venue` vazio na tabela de campanha (C17, C23) não usam `local-*` na solução de referência — não inventar venue ao portar.

---

## 4. Motor — correções gerais × funcionalidades maiores

`origin/main..HEAD`: `graph.js` +964/−94, `ports.js` +36/−158, `rehearsal.js` +238 (arquivo novo na homologação).

### 4.1 Correções gerais (pequenas, autocontidas — portar cirurgicamente)

| Item | Onde | Na main? | Teste |
|---|---|---|---|
| `defOf(cat,type)` guard — tipo inexistente em save importado não lança `TypeError` (B06) | `graph.js:9` | Não | `engine-integrity.test.mjs` (6/6) |
| `isState`/`isCatalog` guards em relatórios | `graph.js` | Não | `engine-integrity.test.mjs`, `edge-engine.test.mjs` |
| `POWER` + `carriesProgram('poe') === false` (B07) | `ports.js` | Não (main trata PoE como programa) | `engine-redundancy.test.mjs`, `campaign7.test.mjs` |
| `carriesSignal` como alias explícito, separação programa/controle/alimentação | `ports.js`, `graph.js` | Parcial (main só tem `carriesProgram`) | `engine-internal.test.mjs` |
| `missingGroup` / mensagem "Sem energia (AC ou PoE)" | `graph.js:531` | Não | `engine-redundancy.test.mjs` |
| `stars(..., { owned })`, `bill(..., options)` | `graph.js` | Não | depende de inventário (agente D) — **fora deste split** |

### 4.2 Funcionalidades maiores

| Funcionalidade | Exports novos | Autocontida? | Depende de |
|---|---|---|---|
| Crosspoint / roteamento interno | `channelMap`, `channelOk`, `programOutput`, `previewOutput`, `switcherInputs`, `matrixRoute`, `matrixPlan`, `matrixCableAllowed`, `selectedInput`, `selectedPort`, `encoderOutput` | **Sim** — nenhuma fase usa check `channel`; é motor puro | B-01/B-02; `tests/engine-routing.test.mjs` (22), `engine-internal.test.mjs` (15) |
| Redundância de internet | `linkState`, `linkUsable`, `switchLink`, `internetHealth`, `linkContingencies`, `computeActive` com `altReq`, check `redundancy` | **Quase** — `linkContingencies` ainda não é consumido por `simulateRehearsal` | B-01; dados de ensaio (D-09) para integração total |
| Distância por cenário | `cableLengthCheck`, `CABLE_LIMITS`, `cableLimit`, `lengthProblems`, check `cableLength/length` | Núcleo sim; limites vêm de `venues.js` | `src/data/venues.js` (agente D, D-08); `engine-routing.test.mjs` |
| Áudio / redes / energia | `videoProfile`, `audioProfile`, `powerProfile`, `transportClass`, `separationWarnings`, `PROTOCOLS`, `protocolOf`, `networkWarnings`, `powerBudget` | **Sim** — perfis são derivados de portas declaradas; não inventam especificação | `equipment.js` com `power`/`consumption`/`capacityVa` (B-07) para `powerBudget` completo |
| Ensaio / imprevistos | `rehearsalReport`, `rehearsalTimeline`, `injectFailure`, `simulateRehearsal` (`src/data/rehearsal.js`) | **Não** — usa `computeActive` e o evento `phantom`; integração `internet-oscila` é parcial | B-04 + B-01; **conflito de posse com D-09** (agente D já lista `rehearsal.js`) |

---

## 5. Capas das fases elegíveis

`src/data/covers.js` tem **61 entradas**, uma por fase, todas com arquivo existente em `assets/covers/*.webp` (61 arquivos). A main **não tem** `covers.js` nem `assets/covers`.

Regra: `assets/covers/<id>.webp` — exatamente o id da fase. As **44 capas elegíveis** são:

`f8-camara`, `f9-telejornal`, `f10-debate`, `f11-formatura`, `f12-leilao`, `f13-casamento`, `f14-entrevista`, `f15-podcast-4`, `f16-congresso`, `f17-volei`, `f18-basquete`, `f19-futebol`, `f20-kart`,
`c1-esports`, `c2-aula-magna`, `c3-feira-negocios`, `c4-show-acustico`, `c5-podcast-plateia`, `c6-treinamento-encoder`, `c7-telejornal-gc`, `c8-festival-led`, `c9-movel-esportiva`, `c10-externa-4g`, `c11-formatura-telao`, `c12-podcast-ifb`, `c13-documentario-campo`, `c14-cozinha-ao-vivo`, `c15-arena-esports-2`, `c16-congresso-hibrido`, `c17-casamento-externo`, `c18-comedia-clube`, `c19-telemedicina`, `c20-aula-remota`, `c21-leilao-arte`, `c22-desfile-moda`, `c23-feira-agro`, `c24-culto-natal`, `c25-final-campeonato`, `c26-festival-inverno`, `c27-opera-legendas`, `c28-apuracao-eleitoral`, `c29-formatura-militar`, `c30-final-esportiva`, `c31-estudio-ptz-remoto`.

As outras 17 capas (`f0-*`, `b1`, `b2`, `f1`–`f7`) pertencem à carreira inicial e às fases que **já estão na main** — não reenviar. Ligaçao das capas na tela de fases é UI (agente A); este split entrega só dados + assets + teste.

---

## 6. Testes Node por lote (executados nesta auditoria)

| Lote | Testes Node (passam na homologação) |
|---|---|
| Catálogo 253 itens | `catalog-expansion.test.mjs` 4/4, `catalog-icons.test.mjs` 6/6, `catalog.test.mjs` 47/47, `i18n-equipment.test.mjs` 7/7 |
| F8–F20 | `engine.test.mjs` 73/73 (laço sobre `BRIEFINGS`), `catalog.test.mjs` 47/47 (F8–F17 específicos + referências/alternativas), `assessments.test.mjs` (F8/F10/F19), `i18n-phases.test.mjs` (F14/F20) |
| C1–C6 | `campaign2.test.mjs` 8/8 |
| C7–C12 | `campaign3.test.mjs` 8/8 |
| C13–C18 | `campaign4.test.mjs` 6/6 |
| C19–C24 | `campaign5.test.mjs` 7/7 |
| C25–C30 | `campaign6.test.mjs` 6/6 |
| C31 | `campaign7.test.mjs` 10/10, `engine-ptz.test.mjs` 8/8, `engine-redundancy.test.mjs` 14/14 |
| Correções gerais | `engine-integrity.test.mjs` 6/6, `motor-expansion.test.mjs` 5/5 |
| Crosspoint/roteamento | `engine-routing.test.mjs` 22/22, `engine-internal.test.mjs` 15/15 |
| Distância/perfis/energia/rede | `engine-routing.test.mjs`, `engine-advanced.test.mjs` 6/6, `audio-pro.test.mjs` 8/8, `engine-internal.test.mjs` |
| Redundância | `engine-redundancy.test.mjs` 14/14, `planning.test.mjs` (parte), `event-cycle.test.mjs` (parte) |
| Ensaio | `rehearsal.test.mjs` 10/10, `tests/e2e/qa_rehearsal.py` |
| Capas | `covers.test.mjs` 4/4, `tests/e2e/qa_covers.py` (6/6 registrado) |

---

## 7. PRs propostos

Ordem = sequência recomendada; itens com a mesma ordem podem ser paralelos. Títulos no padrão usado em `docs/entrega/pr-split-operation.md`.

| ID candidato | Arquivos | O que já está na main | Dependências | Maturidade | Riscos | PR sugerido (título no padrão) | Ordem |
|---|---|---|---|---|---|---|---|
| **B-01** | `src/data/ports.js` (só adições `phantom`/`ctrl`, `POWER`, `carriesSignal`), `tests/motor-expansion.test.mjs` (extend), `tests/engine-integrity.test.mjs` | 24 tipos + i18n inline + `CONTROL`/`carriesProgram`; `PHYSICAL_CABLES` sem NDI/Dante | Nenhuma | **Validado** — 5/5 + 6/6 | Homologação apaga i18n e inclui `ndi`/`dante` em cabos físicos; não copiar arquivo inteiro | `Portas phantom/ctrl e POWER: alimentação e controle fora do programa` | 1 |
| **B-02** | `src/engine/graph.js` (cirúrgico), `tests/engine-integrity.test.mjs`, `tests/security-local.test.mjs` | `carriesProgram`, `TRANSPARENT_ROLES`, `reachedBypass`, `applyDifficulty`, `savedDifficulty`, `findProblem` | B-01 | **Validado** | Não apagar `bypass` da main; `stars({owned})` depende de inventário (D-07) — deixar fora | `Motor tolerante a saves malformados e separação programa/alimentação (B06/B07)` | 2 |
| **B-03** | `src/engine/graph.js`, `tests/engine-routing.test.mjs`, `tests/engine-internal.test.mjs` | Nada de crosspoint; `canConnect`/`onAir`/`evaluate` já existem | B-01, B-02 | **Validado** — 22/22 + 15/15 | Nenhuma fase usa check `channel`; feature é autocontida. Mensagens de erro pt-only precisam passar pelo molde i18n da main | `Crosspoint e roteamento interno: matrix, program/preview e seleção por porta` | 3 |
| **B-04** | `src/engine/graph.js`, `tests/engine-redundancy.test.mjs`, `tests/planning.test.mjs` (parte) | `computeActive` simples; nenhum `linkState`/`internetHealth` | B-01, B-02 | **Validado** — 14/14 | `linkContingencies` ainda não é consumido por `simulateRehearsal`; links legados não declarados devem continuar valendo por role | `Redundância de internet: link primário/backup, failover e fontes alternativas (AC ou PoE)` | 4 |
| **B-05** | `src/engine/graph.js`, `src/data/venues.js` (limites), `tests/engine-routing.test.mjs`, `engine-advanced.test.mjs`, `audio-pro.test.mjs` | `CABLE_LIMITS` não existe; bill e perfis não existem | B-01, B-02; dados de planta de **D-08** para limites por cenário | **Validado** — 22+6+8 testes | Núcleo autocontido; limites dependem de `venues.js`. Não inventar consumo elétrico nem especificação de fabricante | `Distância, perfis e auditoria: comprimento de cabo, áudio/rede/energia e separação de transporte` | 4 |
| **B-06** | `src/data/rehearsal.js`, `tests/rehearsal.test.mjs`, `tests/e2e/qa_rehearsal.py` | Não existe | B-01, B-04; **D-09** (agente D já possui `rehearsal.js` no escopo) | **Parcial** — 10/10, mas `internet-oscila` não usa contingência externa | Conflito de posse com D-09: fundir em D-09 ou entregar apenas os hooks do motor aqui | `Ensaio de estabilidade: relatório, injeção de falhas e timeline de contingência` | 5 (com D-09) |
| **B-07** | `equipment-extra-a/b/c.js`, `equipment-art.js`, `taxonomy.js`, `equipment.js` (mesclar 253 IDs mantendo i18n inline), `tests/catalog*.test.mjs`, `i18n-equipment.test.mjs` | 168 IDs (inclui `local-tomada-remota`); 66 roles; 24 portas | B-01 (2 itens com `ctrl`/`phantom` + `altReq`), B-02 | **Validado** — 4+6+47+7 testes | Converter 253 itens para `{pt,en,es}`; não remover `local-tomada-remota`; 4 itens existentes ganham portas (sem trocar IDs) | `Catálogo 420 itens: 253 equipamentos novos em três módulos e taxonomia completa` | 5 |
| **B-08** | `src/data/briefings.js` (F8–F10), `src/data/solutions.js`, `campaign3.js`/`campaign6.js` (C7/C28) + soluções, `tests/engine.test.mjs`, `catalog.test.mjs`, `campaign3/6.test.mjs` | F1–F7; 10 checks do motor; 66 roles | Nenhuma (usa só equipamentos da main) | **Validado** | Textos da homologação são strings; precisam virar `{pt,en,es}` inline antes do merge | `TV e debate: câmara, telejornal, apuração e telejornal com GC (F8–F10, C7, C28)` | 3 |
| **B-09** | `briefings.js` (F11–F13), `solutions.js`, `campaign3/4/5/6.js` + soluções, `tests/engine.test.mjs`, `catalog.test.mjs`, `campaign3/4/5/6.test.mjs` | Nada das fases F11–F13/C11/C17/C21/C29 | B-08 (ordem de progressão) | **Validado** | `requires` encadeado; C17/C23 não têm `local-*` na referência — não inventar venue | `Cerimônias: formatura, leilão e casamento (F11–F13, C11, C17, C21, C29)` | 4 |
| **B-10** | `briefings.js` (F14–F16), `solutions.js`, `campaign2/3/4/5.js` + soluções, `tests/engine.test.mjs`, `catalog.test.mjs`, `campaign2/3/4/5.test.mjs` | F1–F7 e os checks `fed`, `shows`, `monitor`, `through` | B-08 | **Validado** | Cadeia de retornos (IFB, fones, stagebox) depende só de IDs da main; conferir `fed`/`through` após i18n | `Áudio e conversação: entrevista, podcast, congresso e retornos (F14–F16, C5, C12, C13, C16, C19)` | 4 |
| **B-11** | `briefings.js` (F17–F20), `solutions.js`, `campaign2/3/4/6.js` + soluções, `tests/engine.test.mjs`, `catalog.test.mjs`, `assessments.test.mjs`, `campaign2/3/4/6.test.mjs` | `f6-futsal` já existe (não reenviar); checks `via`/`through` já existem | B-08 | **Validado** | **Não incluir** `sports-engine-bridge`, `sports-3d-adapter`, `stadium3d` nem nada da PR #33 (escopo D-02/D-03) | `Esportes 2D: vôlei, basquete, futebol, kart e finais (F17–F20, C1, C9, C15, C25, C30)` | 4 |
| **B-12** | `campaign2/3/4.js`, `campaign5.js` (C2,C3,C4,C6,C8,C14,C18), `solutions*.js`, `tests/campaign2/3/4.test.mjs` | Nada (são fases novas) | B-08 | **Validado** | Sem dependência de equipamento novo; só tradução e ordem `minLevel`/`requires` | `Escola, varejo e show acústico: aula magna, feira, treinamento e cozinha (C2–C4, C6, C8, C14, C18)` | 5 |
| **B-13** | `campaign5/6.js` (C20,C22,C23,C24,C26,C27), `solutions-campaign5/6.js`, `tests/campaign5/6.test.mjs` | Nada | B-08 | **Validado** | LED/DMX são portas de controle já existentes na main; não exigir iluminação funcional | `Cultura e externa: desfile, feira agro, Natal, festival de inverno e ópera (C20, C22–C24, C26, C27)` | 5 |
| **B-14** | `campaign7.js`, `solutions-campaign7.js`, `equipment.js` (patch `cam-ptz-ndi`), `equipment-extra-a.js`, `tests/campaign7.test.mjs`, `engine-ptz.test.mjs`, `engine-redundancy.test.mjs` | Nada de C31; `intercom`/`tally` já existem | B-01 (ctrl/PoE), B-04 (`altReq`), B-05 (rede), B-07 (4 itens novos) | **Validado** — 10+8+14 | Único lote que depende de itens/portas novos; PoE na main é programa (corrigir antes); ligação da capa é UI (A) | `Estúdio remoto PTZ/NDI: controle separado, PoE e redundância (C31)` | 6 |
| **B-15** | `src/data/covers.js`, `assets/covers/*.webp` (44 elegíveis), `tools/covers/generate.py`, `tests/covers.test.mjs`, `tests/e2e/qa_covers.py` | Nenhuma capa; 17 capas de carreira/F1–F7 não devem ser reenviadas | IDs das fases B-08..B-14 (mapa é por id); UI de exibição é agente A | **Validado** — 4/4 Node + 6/6 QA registrado | `covers.js` é gerado — não editar à mão; gerar com a ferramenta e conferir os 44 arquivos | `Capas 16:9 das 44 fases novas e mapa canônico id → capa` | 6 |

### 7.1 Grafo de dependências

```
B-01 (portas) ─┬─> B-02 (correções) ─┬─> B-03 (crosspoint)
               │                     ├─> B-04 (redundância) ─┬─> B-06 / D-09 (ensaio)
               │                     └─> B-05 (distância/perfil/energia)
               └─> B-07 (catálogo) ──────────────────────────────┐
B-08 (F8–F10/C7/C28) ─> B-09 ─> B-10 ─> B-11 ─> B-12 ─> B-13   ├─> B-14 (C31)
B-08..B-14 ───────────────────────────────────────────────────────┴─> B-15 (capas)
```
Paralelos naturais: B-02/B-08 (ordem 2); B-03/B-04/B-05/B-09/B-10/B-11 (ordem 3–4); B-07/B-12/B-13 (ordem 5).

---

## 8. Evidência empírica e comandos de verificação

Comandos executados **somente leitura** na árvore de homologação:

```
git branch -a
git merge-base origin/main HEAD                       # a0fd8cf…
git archive -o %TEMP%\onair-main-src.zip origin/main src   # extrair main em temp (sem checkout)
npm test                                              # 906 pass / 1 skip / 0 fail
node --test tests/catalog.test.mjs tests/catalog-expansion.test.mjs tests/catalog-icons.test.mjs
    → 57 testes, 57 pass
node --test tests/engine.test.mjs tests/campaign2.test.mjs … tests/campaign7.test.mjs
    → 118 testes, 118 pass
node --test tests/engine-routing.test.mjs tests/engine-internal.test.mjs tests/engine-advanced.test.mjs \
             tests/engine-ptz.test.mjs tests/engine-redundancy.test.mjs tests/motor-expansion.test.mjs \
             tests/audio-pro.test.mjs tests/covers.test.mjs tests/rehearsal.test.mjs
    → 92 testes, 92 pass
```

Verificações de não duplicação e de integridade (reexecutar após cada PR):

```
git grep -n "reachedBypass\|TRANSPARENT_ROLES\|applyDifficulty\|savedDifficulty" origin/main -- src/engine/graph.js
git grep -n "local-tomada-remota" origin/main -- src/data/equipment.js
node -e "import('./src/data/equipment.js').then(m=>console.log(m.EQUIPMENT.length))"
node -e "import('./src/data/briefings.js').then(m=>console.log(m.BRIEFINGS.map(b=>b.id).join(',')))"
node -e "import('./src/data/covers.js').then(m=>console.log(Object.keys(m.COVERS).length))"
node -e "import('./src/data/ports.js').then(m=>console.log(Object.keys(m.PORTS).join(',')))"
npm test
```

Critérios de aceite: (1) nenhum ID/role/check da main removido; (2) `npm test` verde: verde em cada PR; (3) textos novos em `{pt,en,es}` inline como na main; (4) nenhum arquivo de UI/3D/Supabase neste split; (5) C31 só depois de B-01/B-04/B-07; (6) `rehearsal.js` não entregue duas vezes (B-06 × D-09).

---

## 9. Leitura final

A frente de conteúdo é **quase toda autocontida**: 251 dos 253 itens novos e 43 das 44 fases novas usam apenas portas, roles e checks que a main já tem. O único ponto de acoplamento real é C31 (`ctrl`, PoE/altReq, 4 itens novos) e, de forma transversal, a estratégia de i18n — que é o maior risco de regressão deste split. O motor grande (crosspoint, redundância, distância, áudio/rede/energia) é funcionalidade nova e pode ser entregue em paralelo às fases, desde que B-01/B-02 venham primeiro e que `reachedBypass`/i18n da main sejam preservados.
