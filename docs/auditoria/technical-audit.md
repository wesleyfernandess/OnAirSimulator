# Auditoria técnica independente — OnAirSimulator

Data: 2026-12-05. Orquestração: quatro agentes independentes, somente leitura, com execuções locais reais (Node, Playwright, Git, SQL estático). Nenhum achado foi aceito sem evidência de código.

## Referências atualizadas (prevalecem sobre o prompt)

- `main`: `8523b0b` (PR #38 incorporado; o prompt citava `e8646d1`).
- PR #30 (homologação): `f500764`, ABERTO.
- PR #33 (replay): `debdcff`, ABERTO; `merge-base 6051510`, 12 ahead / 54 behind em relação à homologação — divergência profunda (490 arquivos, 9613+/85274-).
- PRs #31, #34, #35, #36, #37 e #38: incorporados oficialmente. PR #38 trouxe um segundo sistema de i18n.
- Issues abertas: #2, #4, #5, #10, #12, #16, #17, #22, #23.

## Metodologia e limites

Classificações: **confirmada** (reproduzida com código/API real), **potencial** (condição de corrida ou caminho alcançável não reproduzido), **risco**, **defeito**, **débito**, **decisão de produto**. Não rotulei `innerHTML`, LocalStorage ou CORS como vulnerabilidade automaticamente: contexto e explorabilidade foram avaliados.

Não executei: migrations/Edge Functions em Postgres hospedado, teste de invasão externo, playtest humano, 30 minutos reais de produção, integração com vMix/OBS reais. Esses itens seguem como limites explícitos, não como entregas.

## Achados de segurança (Agente A)

| ID | Classificação | Arquivo | Evidência resumida | Impacto / correção |
|---|---|---|---|---|
| A01 | confirmada | `supabase/migrations/0001_initial.sql:261`, `0005:23,100-103`, `submit-run/index.ts:61` | PK da leaderboard `(season_id,user_id,phase_id)`; `score = stars*1e6 + profit`; submit não envia season. Fácil e Profissional competem na mesma linha. | Ranking injusto. Incluir difficulty/version/mode/season na chave e passar season ativa. |
| A02 | confirmada | `start-run/index.ts:31,179-190`; `submit-run/index.ts:295,402-406,487-489`; `0004_rewards.sql:78-84` | `MODES` aceita sandbox/academy/sos; submit seleciona run sem `mode` e RPC não filtra; UI promete "não pontua". | Modos de treino podem gerar XP/dinheiro/cartas. Rejeitar `mode !== 'campaign'` no submit. |
| A03 | potencial | `0005_rewards_serialization.sql:62,82-88`; `0001_initial.sql:423-425` | `SELECT ... FOR UPDATE` em `career_progress` sem `IF NOT FOUND` nem upsert anterior; linha existe hoje via trigger de novo usuário. | Concorrência no primeiro acesso se a linha faltar. Inserir linha antes do lock ou `pg_advisory_xact_lock(hashtextextended(user_id,0))`. |
| A04 | confirmada | `0001_initial.sql:148-149`; `checkVersionHashes` | Hashes nullable; compara só não-nulos e marca `legacy` quando ambos nulos; nulo parcial passa. | Resultados entre versões inconsistentes. Exigir hashes em versões novas; isentar apenas legado com data. |
| A05 | decisão | `start-run/index.ts:16-20`, `submit-run/index.ts:45-49` | CORS `*` com JWT validado, sem cookies. | Não é vulnerabilidade confirmada. Allowlist + `Vary: Origin` se houver frontend próprio. |
| A06 | decisão | `src/ui/app.js:135,143-145`; `src/data/saves.js` | Bootstrap faz `JSON.parse` e merge direto; `migrateSave` existe mas é usado só em testes. | Save v1 com `xp:"999"` sobrevive sem normalização. Integrar `migrateSave` ao bootstrap. |
| A07 | decisão | 98 `innerHTML` em `src/ui/` | Dados dinâmicos passam por `esc`/`escapeHtml`; payload `<img src=x onerror=...>` é escapado. Demais são templates estáticos/enums. | Sem sink explorável encontrado. Manter escaping e adicionar lint/auditoria automatizada. |
| A08 | decisão | `src/i18n/index.js:15-16,158`, `src/i18n/strings.js` | 152 chaves achatadas + 1692 chaves aninhadas; `t()` consulta `STRINGS` primeiro; só 5 rótulos aplicados em runtime; catálogo segue em PT. | Cobertura parcial. Unificar contrato e ligar `localizeEquipment`. |
| A09 | risco | `.github/workflows/pages-supabase.yml:35,38,58,78`, `index.html:27-28` | Actions em tags móveis, sem pin SHA/Dependabot; SDK jsDelivr versão fixa sem SRI. | Supply chain. Pin por SHA, SRI ou auto-hospedagem. |
| A10 | decisão | `.env.local` (ignorado) | Chaves demo do Supabase local, não versionadas; `supabase-config.js` permanece nulo. | Sem segredo real exposto. Manter ignorado e nunca reusar demo em produção. |

## Achados de motor e jogo (Agente B)

| ID | Classificação | Arquivo | Evidência | Correção |
|---|---|---|---|---|
| B01 | defeito confirmado | `src/engine/graph.js:225-229` | `selectedInput` casa `c.from.port` antes de `c.from.uid`; duas câmeras com `out-sdi-1` colidem e o monitor mostra a câmera errada. | Filtrar por uid antes da porta. |
| B02 | defeito confirmado | `src/data/solutions.js:1143,1153,1208,1218` | Alternativas f18/f19 ligam replay e GC na mesma `in-hdmi-1`; `canConnect` = `busy`, mas `stars()` = 3. | Mover GC para entrada livre; varredura de endpoints duplicados em todas as soluções. |
| B03 | defeito confirmado | `src/data/solutions.js:1191`, `src/data/sports.js:119` | `modem-4g` recebe só AC; check `internet min2` passa sem RJ45. | Exigir sinal/reach por fonte `internet` ou renomear requisito. |
| B04 | defeito confirmado | `src/engine/graph.js:165-177,338-343` | Rota `program` fantasma é aceita e bloqueia a câmera real no ar. | Validar refs contra pontas de cabo/portas; rota inválida ignorada com aviso. |
| B05 | defeito | `src/engine/graph.js:183-214,317-355` | `matrixRoute` declarado mas nunca consultado por `onAir`: crosspoint cosmético. | Fazer `onAir` respeitar matriz ou documentar como não-vinculante. |
| B06 | defeito confirmado | `src/engine/graph.js:283,345,357,652` | Tipo desconhecido estoura `.ports`/`.price` em 8 APIs (fuzz com 15% tipo fantasma). | Fallback de catálogo e ignore uids órfãos. |
| B07 | decisão | `src/data/ports.js:37-41` | `carriesProgram('poe')===true` só por legado; `carriesSignal('poe')===false`. Zero consumidores em produção. | Tornar coerente com POWER e atualizar teste legado. |
| B08 | funcionalidade parcial | `src/data/unlocks.js`, `src/data/saves.js` | Nenhum import em `src/ui`/`src/services`; só testes. | Conectar `filterCatalogByCareer`, `migrateSave` e `mergeCloudProgress`. |

Invariantes verificados com API real: energia ✅, saída→entrada ✅, porta ocupada ✅, cabo de controle ✅, distribuidor ✅, matriz ⚠️, monitor ❌, switcher ❌, encoder ✅, rede≠internet ✅ (com ressalva B03). Fuzz: 19/20 grafos válidos, 0 divergências `onAir`/BFS, 0 estados impossíveis, 0 custos negativos; 1 grafo corrompido com TypeError. `f6-futsal` e `f19-futebol`: referência 3 estrelas; alternativa de f19 é fisicamente impossível (B02).

## Achados de UI, acessibilidade e i18n (Agente C)

| ID | Classificação | Arquivo | Evidência | Correção |
|---|---|---|---|---|
| C01 | defeito confirmado | `src/ui/app.js:1492` | `showModal` só adiciona `show`; Tab sai do modal. | Trap de foco + `inert` no fundo. |
| C02 | defeito confirmado | `src/ui/app.js:2005` | Escape não fecha briefing quando `seen` falso. | Escape consistente e restauração de foco. |
| C03 | defeito | `src/ui/app.js:2004` | Escape em resultado devolve foco para BODY. | Focar botão de origem. |
| C04 | defeito | `index.html:198,359` | `#tCat`/`#tSide` sem nome acessível quando JS falha. | `aria-label` estático. |
| C05 | acessibilidade | `index.html:308-310` | Checklist "ok" apenas círculo verde. | ✓ + texto/aria por item. |
| C06 | acessibilidade | `index.html:259-264`, `646` | Porta conectada muda só `fill`. | `aria-pressed` e rótulo com tipo/estado. |
| C07 | acessibilidade | `index.html:247-253` | `.sig`, `.dev.air` só por cor. | Badge textual/padrão. |
| C08 | acessibilidade | `index.html` vários | Alvos de 24–38px a 320px (`#bLang`, `#bDiff`, `.port`, `.info`, `.x`). | Mínimo 44px. |
| C09 | contraste | `index.html:244,412,415` | `#59606b` sobre `#1e2229` = 2,52:1. | `#9aa4b2`. |
| C10 | decisão | `index.html:85,314,317,320,328` | Verba/lucro só por cor. | Prefixo `+/-` e texto "estourou a verba". |
| C11 | débito | `index.html:37`, `signal-monitor.css:10` | 97 cores/15 raios em 4 fontes; mesmo verde `#2fcf63` vs `#7ee787`. | Tokens semânticos canônicos. |
| C12 | responsiveness confirmado | `index.html:64,90` | 768×1024: `scrollWidth=801`; EN/ES 430×932: `478`. | Corrigido nesta rodada (rótulo curto ≤1100, compressão ≤480). Ver `qa_responsividade.py` 99/99. |
| C13 | decisão | `src/i18n/*` vs `origin/main:src/i18n/*` | APIs concorrentes `t(lang,key)` vs `t(key,vars)`; storages `onair-lang` vs `onair-idioma-v1`; 0 chaves em comum entre os dois `strings.js`. | Escolher contrato oficial; adaptadores, não dois sistemas. |

## Achados de integração (Agente D)

| ID | Classificação | Arquivo | Evidência | Correção |
|---|---|---|---|---|
| D01 | defeito confirmado | `src/ui/extras.js:113` | `getSolutions: () => []`: nenhuma solução salva aparece; `briefing` não é passado. | Passar `REFERENCES` e briefing da fase. |
| D02 | defeito confirmado | `src/ui/extras.js:114`, `editor.js:296-313` | `mountEditor({host})` sem `onTest`; "Testar cenário" não chega à bancada. | Evento `onair:editor-test` com `noCareer: true`. |
| D03 | defeito | `src/ui/replay-host.js:118-134` | Host replay é async e não tem `destroy`; troca rápida de módulo pode reaparecer. | Adapter com flag `cancelled`. |
| D04 | defeito confirmado | `src/data/event-cycle.js:217-243`, `tests/event-cycle.test.mjs:484-504` | `normalizeEvidence` aceita qualquer string; `panel.advance('operacao','feito')` conclui etapa sem operar. Nenhum `link*` é chamado pela UI. | Política de evidência por etapa + payloads reais. |
| D05 | defeito | `src/ui/extras.js:118,130` | `mountEventCycle` não recebe chapter/seed e não remonta em `onair:phase`. | Passar capítulo/seed e recriar módulo. |
| D06 | funcionalidade parcial | `src/data/production-flow.js:34-37,159-210` | `REFERENCES` pré-resolvida; visitas copiam `correct`; ensaio sem falhas; `ok:true` fixo em operação/falhas/desmontagem. | Marcar `source:'demo'` e aceitar payloads reais. |
| D07 | bloqueio de integração | PR #33 `debdcff` | Motor esportivo tem 8 câmeras, `TICK_RATE=30`, `EVENT_TYPES`, `ReplayEngine`, `SnapshotRingBuffer`; contrato da homologação fixa 4 câmeras em `/1`. | Ponte versionada `/2`; rebase/cherry-pick da subárvore, nunca merge direto. |
| D08 | informativo | `src/integrations/*` | `ADAPTER_MODE='mock'`, `realConnection:false`, gateway `enabled:false`, `transport:'contract-only'`. | Manter rótulos honestos. |

Testes superficiais identificados: `editor.test.mjs:347-353`, `planning.test.mjs:312-329`, `replay-host.test.mjs:93-114`, `production-flow.test.mjs:5-25`, `event-cycle.test.mjs:484-504`.

## Estado dos achados nesta rodada

Corrigidos e verificados nesta rodada: A01, A02, A03, A04, A06, B01, B02, B04, B06, B07, C01, C02, C08, C11, C12, D01, D02, D03, D04, D05, D06. Parciais (documentados, não concluídos): A08, B03, B05, B08, C05, C06, C07, C09, C10, C13. Os demais permanecem OPEN/BLOCKED/DECISION. Nenhum achado externo foi declarado resolvido sem evidência.

## Priorização proposta ao Wesley (PRs menores)

1. Segurança: recompensas, modos, ranking e saves (A01–A04, A06).
2. Motor: monitor, switcher, alternativas f18/f19, robustez de import (B01–B06).
3. Integração: comparador/editor/ciclo (D01–D04).
4. UI: foco, Escape, alvos e tokens (C01–C12).
5. Replay: ponte `/2` e oito câmeras após rebase do PR #33 (D07).
6. i18n: adotar contrato da main e migrar o legado (A08, C13).

## Evidência da rodada

- `npm test`: 757/757.
- QA de navegador: 950 verificações em 40 QAs, 0 falhas.
- `qa_producao_jogavel.py`: 6/6 com 17 etapas concluídas por cliques.
- `qa_acessibilidade.py`: 7/7; `qa_responsividade.py`: 99/99 em 11 resoluções × 3 idiomas.
- `qa_integracao.py`: 8/8; `qa_ciclo.py`: 30/30.

Limites que permanecem: PR #33 não mesclado; partida esportiva local sintética; vMix/OBS reais; Supabase hospedado; playtest humano; 30 minutos reais.

## Fechamento da rodada

Adaptador de i18n entregue (`t(chave, vars)` e storage duplo) com proposta de unificação em `docs/contratos/i18n-unificacao.md`. Unificação completa depende de decisão do Wesley sobre o dicionário oficial. Nenhum merge foi feito.
