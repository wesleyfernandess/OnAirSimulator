# Motor técnico em profundidade — entrega do Agente 2

Data: 2026-12-05. Branch: `eddy/homologacao-expansao`. Base informada: `b6eeaae`;
durante a execução a branch avançou para `52d4436` por trabalho concorrente de
outros agentes no **mesmo worktree**. Não houve commit/push deste agente e não
foram tocados `index.html`, `app.js`, `extras.js`, `solutions.js`, `ports.js`,
`main/` ou `worktrees/`.

## Arquivos alterados (somente os permitidos)

| Arquivo | Conteúdo |
|---|---|
| `src/engine/graph.js` | C01 (crosspoint real), C02 (links), C03 (`cableLengthCheck`), C04–C07 (perfis), novos checks de `evaluate` |
| `src/data/venues.js` | C03: `phaseCableLimits`, `cableLimitsFor`, `cableLengths` usando limites do cenário |
| `tests/engine-routing.test.mjs` | 22 testes novos (C01, C03, C04–C07, C08) |
| `tests/engine-redundancy.test.mjs` | 14 testes novos (C02, incluindo ensaio) |
| `docs/entrega/motor-profundidade.md` | este relatório |

---

## APIs novas (todas puras)

### C01 — crosspoint de matriz com consequência real

| API | Contrato |
|---|---|
| `matrixPlan(state, uid, cat?, active?, cache?)` | `null` = sem declaração (contrato antigo). Com declaração, devolve `{ uid, declared, pairs, inputs:Set, outputs:Map }` somente com crosspoints cuja entrada e saída tenham cabo real **e** cuja fonte esteja ativa. Rota inválida devolve plano com conjuntos vazios: **não cria sinal**. |
| `matrixCableAllowed(state, cable, cat?, active?, cache?)` | `false` quando a saída da matriz não foi habilitada ou a entrada não participa de nenhum crosspoint válido. |

Declarações aceitas: `state.routes[uid].matrix`, `state.crosspoints[uid]` e
`state.matrix[uid]`, com `{from,to}` / `{input,output}` / índices numéricos ou
ids de porta reais (`in-hdmi-3` → índice 3; uid fantasma sem dígitos é
rejeitado). `matrixRoute` passou a ler `state.matrix` também.

Aplicação real: `onAir` (portas de matriz filtradas nos dois sentidos da BFS),
`sourcesOf`/`showing`, `encoderOutput` e `programOutput`, além de `fedFromRoles`
e `reachedVia`. `computeActive` **não** foi alterado por crosspoint: energia é
física, crosspoint é sinal (teste C01.12).

Evidência (`tests/engine-routing.test.mjs`): 1→1, 2→1, troca sem mexer nos
cabos, uma entrada → duas saídas, entrada desconectada, fonte desenergizada,
cinco formas de rota inválida, `crosspoints`/`matrix`, `showing`, `encoderOutput`
e `evaluate` (`reach`) — 13 casos.

**Limitação honesta:** a validade do crosspoint usa *energia da fonte*, não um
ponto fixo caminho-a-caminho; se houver duas rotas alternativas fora da matriz,
o fluxo externo continua valendo. O pareamento i→i padrão de `matrixRoute`
continua sendo apenas descrição (não restringe) quando não há declaração —
restri-lo quebraria a compatibilidade das montagens antigas. Nenhuma UI declara
`state.matrix` hoje (`app.js` não é editável aqui): a funcionalidade é real na
API, mas ainda precisa de painel para ser usada pelo jogador.

### C02 — redundância de internet com estado de link

| API | Contrato |
|---|---|
| `linkState(state, uid, cat?)` | `{ uid, role:'primary'\|'backup', status:'up'\|'standby'\|'down', declared, active, failed, failedAt, switchedAt, outages }`. Sem declaração: `status:'up'`, `declared:false` (modem 4G antigo continua contando por role). |
| `linkUsable(state, uid, cat?)` | Só `up` é caminho; `standby` está pronto mas não conduz; `down` não conduz. |
| `switchLink(state, op, status?, at?)` | Puro. `switchLink(s,{failedUid,backupUid,at,interruptionMs})`; `switchLink(s,{restoreUid,at})`; forma curta `switchLink(s,uid,'down'|'restore'|'up',at)`. Registra `failedAt`, `switchedAt` e `outages[]` com `startedAt/endedAt/ms`. |
| `internetHealth(cat, state, options?)` | `{ declared, status:'undeclared'\|'healthy'\|'switched'\|'down', warning:'redundância não declarada', primary, backup, activeUid, interruptionMs, outageCount, outages, healthy, resilient, internetUids }`. |
| `linkContingencies(cat, state)` | `{ 'internet-oscila': boolean }` para passar como `contingencies` de `injectFailure`. |

Storage: `state.links[uid]` (aceita também `state.linkStates[uid]` e
`device.link`). `computeActive` desenergiza equipamento com link `down`; `onAir`
não semeia links `standby`/`down`; `evaluate` ganha o campo `link` e o check
`{type:'redundancy'}`; `internetHealth` influencia o ensaio por
`linkContingencies` (teste C02.13 usa `injectFailure` real).

**Limitação honesta:** `src/data/rehearsal.js` não estava na lista de arquivos
permitidos. O ensaio passa a ser influenciado de duas formas: (a) falha
declarada desenergiza o device via `computeActive`, que o `rehearsalReport` já
consulta; (b) o chamador deve repassar `linkContingencies(...)` ao
`injectFailure`. `simulateRehearsal` não aceita `contingencies` externo para
`internet-oscila`, então a comutação **automaticamente** só entra no ensaio
quando o integrador fizer essa ponte (fora do escopo destes arquivos).

### C03 — distância por posição e limite do cenário

`cableLengthCheck(cat, state, { venue?, limits?, scale?, bonus?, useDeviceXY? })`
devolve problemas `{ kind:'length', id, type, from, to, length, limit, msg }`.
Com `venue`, usa `placements` (metros) e o bônus da visita; sem venue, usa `x/y`
dos devices multiplicados por `scale` (padrão 1 — os `x/y` da bancada são
pixels no editor, então quem integra deve converter). `evaluate` aceita checks
`cableLength`/`length` (com `cable`, `limits`, `maxM`) e expõe `length` no
resultado quando `venue`/`limits` são passados.

`venues.js`: `phaseCableLimits(phase, seed)` (lê `phase.cableLimits`) e
`cableLimitsFor(venue)` (lê `venue.limits`, `measurements.hdmiMax`,
`visit.minSdiDistance` e só então o perfil universal); `cableLengths` agora usa
esses limites. Fases sem declaração mantêm exatamente o limite antigo (`hdmi`
10 m etc.), verificado nos testes de integridade.

**Limitação honesta:** nenhuma das 61 fases declara um check `cableLength` e
nenhuma solução declara metragem por cabo (112/112 sem `length`), portanto
**nenhuma fase existente sofre penalidade de distância**; a consequência real
existe para cenários que declararem o check/limites, como provam os testes
C03.02–C03.04.

### C04–C07 — perfis simplificados, sem fabricantes inventados

- `VIDEO_FAMILY`, `conversionNeeded(a,b)`, `videoProfile(def)` — família de
  transporte, resolução/frame rate **só quando declarados**, conversão entre
  baseband/IP/captura.
- `audioProfile(def)` — `level` (mic/line), `phantom`, `gainDb`, `clipping`,
  `fader`, `aux`, derivados de campos declarados ou portas/roles reais.
- `powerProfile(def)` — `consumptionVa`, `capacityVa`, `battery`, `poe`,
  `nobreak`, `source`; sem valor declarado, `null` (não inventa VA).
- `transportClass(type)` e `separationWarnings(state, cat)` — classes rígidas:
  `program`, `fiber`, `video-network`, `audio-network`, `data`, `control`,
  `tally`, `sync`, `power`. NDI/Dante/fibra são transporte; ctrl/tally/genlock/
  timecode/PoE/phantom/AC não são programa (`carriesProgram === false`).

Não houve reescrita do catálogo, nem equipamento/fabricante novo. `fader` e
`clipping` ficam `false`/`null` quando o catálogo não declara — é uma
limitação de dados, não um comportamento resolvido.

---

## C08 — integridade das 61 fases (APIs reais)

Comando usado na suíte: `node --test tests/engine-routing.test.mjs` (teste
C08.01), além de varredura pontual com `evaluate`, `bill`, `stars`,
`networkWarnings`, `separationWarnings`, `internetHealth` e `rehearsalReport`.

Resultado factual:

- **61/61 fases** têm referência e passam em todos os requisitos (`allOk`);
  **61/61** tiram 3 estrelas com `refCost = bill(...).total`.
- **51/51 alternativas existentes** também passam e tiram 3 estrelas.
  10 fases (f1–f10) não têm alternativa em `solutions.js` — não foi inventada.
- **Nenhuma** solução declara estado de link: 112/112 seriam rotuladas
  `redundância não declarada` pela API nova (`internetHealth().warning`).
- **98/106** soluções que usam `local-internet` falham o evento `internet` do
  ensaio em `distanceM:30` (54 referências, 44 alternativas). Exemplos:
  `f1-forum/ref`, `f3-culto/ref`, `c31-estudio-ptz-remoto/alt`.
- **4 soluções** têm modem 4G **apenas por role**, sem cabo RJ45 na entrada:
  `f19-futebol/ref:modem-4g#28`, `f19-futebol/alt:modem-4g#26`,
  `f20-kart/ref:modem-4g#17`, `f20-kart/alt:modem-4g#16`.
- **2 soluções** disparam aviso de congestionamento de switch sem capacidade
  declarada: `c31-estudio-ptz-remoto/ref` e `/alt`.
- **0** soluções declaram rotas de programa sobre controle/sincronismo
  (`separationWarnings` vazio) e **112/112** não têm metragem de cabo.

Conclusão documentada, sem editar `solutions.js`: **as 3 estrelas são
corretas segundo as regras atuais de `evaluate`/`stars`, mas 98 montagens
3-estrelas são tecnicamente duvidosas no ensaio de estabilidade de internet,
4 usam redundância cosmética (role sem caminho de sinal) e 2 ignoram banda de
switch.** Corrigir isso exigiria mexer em fases/soluções/ensaio — fora do
escopo deste agente.

---

## Evidência de execução

```
node --test tests/engine-routing.test.mjs      -> 22/22 passam
node --test tests/engine-redundancy.test.mjs   -> 14/14 passam
node --test tests/engine*.test.mjs tests/planning.test.mjs \
  tests/rehearsal.test.mjs tests/catalog.test.mjs tests/route.test.mjs \
  tests/production-flow.test.mjs tests/integration-fixes.test.mjs \
  tests/saves-integration.test.mjs             -> 245/245 passam
```

`node --check src/engine/graph.js` e `node --check src/data/venues.js`: OK.

### Estado do `npm test` completo e incompatibilidade documentada

Baseline no início: **758/758 verdes**. Execução final (worktree já com os
arquivos de outros agentes): **829 testes, 827 passam, 1 falha** —
`node --test tests/engine-routing.test.mjs tests/engine-redundancy.test.mjs`
fecha **36/36**.

A falha restante é `tests/edge-engine.test.mjs:49`:
`manifest.json desatualizado: rode node tools/homologacao/build-edge-engine.mjs`.
O bundle `supabase/functions/_shared/` copia `src/engine/graph.js` e grava o
SHA-256 de cada origem. **Qualquer alteração real no motor** — inclusive as
deste agente — invalida o manifest até a regeneração. Os arquivos do bundle não
estão na lista permitida deste agente, portanto **não foram alterados**. Uma
falha transitória de `tests/sports-engine-bridge.test.mjs` (arquivo novo de outro
agente, `null !== 'event-006'`) foi corrigida pelo próprio agente dono durante a
execução e não depende deste motor.

Não foram modificados testes antigos. A incompatibilidade é de **artefato
gerado**, não de comportamento: as 245 verificações de motor/ensaio/planta/
catálogo continuam passando. Ação pendente para o integrador (fora do escopo
deste agente):

```
node tools/homologacao/build-edge-engine.mjs
npm test   # deve voltar a 100% verde
```
