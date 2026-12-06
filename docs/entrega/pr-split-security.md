# Auditoria — recorte de PR de segurança, limpeza 3D e higiene de entrega

**Agente E (Segurança/Revisão) · 2026-12-06 · SOMENTE LEITURA**
Único arquivo alterado: este relatório. Nenhum checkout, commit, push ou PR foi feito.

## 0. Método e evidência de base

- Baseline comparado: `origin/main` = `8523b0b` (branch local `main` = `a0fd8cf`, mais antiga; usei `origin/main`). HEAD auditado = `cc6ffe5` (`eddy/homologacao-expansao`).
- `git diff --name-status origin/main HEAD` → **627 arquivos** divergentes; **nenhum** dos arquivos de segurança listados abaixo existe em `origin/main` (todos são `A` = adicionados). Portanto **não há item de segurança `ALREADY_IN_MAIN`**, exceto o `esc()` de XSS que já existe na main e a política de segredos.
- Hash da CSP recalculado com Node sobre o `<script>` inline de `index.html` normalizado para LF: `NcsVPgSXca7FWkoVAmcYt/VkOsE/Ysrh9t8oCcvjYt4=` — **confere** com `index.html:27`.
- `git ls-files` + `git check-ignore -v` usados para separar arquivos versionados de artefatos locais.
- Não executei migrations em Postgres, Edge Functions em Deno, `npm test` nem playtest; afirmações de "testado" abaixo são as registradas em `docs/auditoria/seguranca-local.md`, `docs/auditoria/technical-audit.md` e nos próprios testes, não uma reexecução minha.

---

## 1. Classificação dos itens de segurança

Legenda: **PR normal** = isolado e portável sem decisão externa; **Draft** = depende de fundação, contrato, credencial ou decisão do Wesley; **INTERNAL_ONLY** = nunca entra no PR; **EXCLUDED_3D** = fora do escopo 3D; **ALREADY_IN_MAIN** = já presente em `origin/main`.

| # | Item | Evidência (arquivo:linha / comando) | Dependência real | Classificação | Recomendação |
|---|---|---|---|---|---|
| S1 | **CSP (meta tag)** | `index.html:27`; hash recalculado confere; `docs/auditoria/seguranca-local.md:14-56` | Nenhuma para o jogo 2D. **Conflito** com `src/services/client.js:52` (`import(config.sdkUrl)`) e `src/config/supabase.js:21` (jsDelivr): `script-src 'self'` bloqueia import dinâmico externo e SRI não é aplicável a `import()` | **PR normal** | Incluir sozinha no PR de segurança. Antes de habilitar online, auto-hospedar o SDK ou revisar `script-src` — não relaxar só para "passar". `frame-ancestors`/HSTS continuam fora (meta não cobre; `seguranca-local.md:35-50`). |
| S2 | **Saves versionados v1→v2→v3** | `src/data/saves.js:1-165` (módulo puro); `src/ui/app.js:38,152` (`migrateSave(raw)` no bootstrap); `tests/saves-integration.test.mjs` | Somente `career.js`/`CAREER_ROLES` e os dois trechos de `app.js`. Corrige A06 (`technical-audit.md:28`, A06 marcado como corrigido na rodada:84) | **PR normal** | Portar módulo + 2 trechos de `app.js` + testes. Verificar `migrateSave({xp:'999'})`, `Infinity`, saves antigos `onair-bancada-*`. Não portar `mergeCloudProgress` junto sem o serviço de nuvem. |
| S3 | **Validação de import / schema** | `src/data/scenario-schema.js:25-37` (CODE_PATTERNS), `49-89` (sanitize: `__proto__`, getters, funções, NaN), `118-164` (refs/portas), `253-259` (`scenarioFromJson` sem lançar); consumido em `src/ui/editor.js:9,235,278` e `src/data/organizations.js:8,217` | `editor.js` e `organizations.js` **não existem em `origin/main`**; só o schema é isolável | **Draft** | PR com `scenario-schema.js` + testes é viável como fundação, mas o vetor explorável (editor/importação) exige os módulos novos. Incluir no PR de segurança apenas se o PR do editor vier junto; caso contrário manter como Draft. |
| S4 | **XSS / escape** | `origin/main:src/ui/app.js:19` já tem `esc()`; achado A07 (`technical-audit.md:29`) sem sink explorável; `docs/auditoria/seguranca-local.md:85-86` (S-01/S-02 fechados) | — | **ALREADY_IN_MAIN** (escape) + **Draft** (teste/endurecimento) | Não reintroduzir `esc()` como "correção nova". Portar apenas `tests/security-local.test.mjs` (opt-in por `ONAIR_SECURITY_PLAYWRIGHT=1`) e a parte de CODE_PATTERNS de S3. Manter auditoria de `innerHTML` (98 ocorrências em `src/ui/`, todas com `esc` ou template estático segundo A07). |
| S5 | **Migration 0006 (integridade competitiva)** | `supabase/migrations/0006_competitive_integrity.sql:17-39` (difficulty, mode, PK composta), `41-155` (RPC), `157-163` (grant só `service_role`); testes `supabase/tests/security-0006*.sql|.mjs` (7 arquivos, `security-0006-run.mjs:42-69` com duas sessões reais) | **Não é autônoma**: depende de `0001_initial.sql` (`leaderboard_entries` PK antiga em `:261`), `0004_rewards.sql`, `0005_rewards_serialization.sql` e dos Edge Functions | **Draft** | Portar como *um* PR de fundação online (0001→0006 + functions + bundle `_shared` + testes). **Bloqueio a corrigir antes:** `0002_rls.sql:235-255` cria `public.leaderboard` com `rank() partition by (season_id, phase_id)`; após a PK de `0006:39` passar a incluir `mode/difficulty/game_version_id`, a view antiga mostra linhas duplicadas/concorrentes entre categorias. Atualizar a view (filtrar `mode='campaign'` e particionar pelas novas colunas). |
| S6 | **submit-run / start-run** | `supabase/functions/submit-run/index.ts:45-48` (CORS `*`), `94` (`unexpected_venue_equipment`), `104-121` (`checkVersionHashes`), `299-341` (modo/versão/hash); `start-run/index.ts:16-19`, `110-155`; CORS `*` avaliado como decisão em A05 (`technical-audit.md:27`) | Dependem de 0001-0006, de `_shared/index.js` / `verify.js` e do bundle gerado por `tools/homologacao/build-edge-engine.mjs`; exigem `SUPABASE_SERVICE_ROLE_KEY` no deploy (fora do repo) | **Draft** | Mesmo PR de S5. Nunca versionar service role. Validar em projeto Supabase local com 2 usuários/anon antes de propor hospedagem; `docs/entrega/MATRIZ-ENTREGA.md:31` marca "Ranking seguro no servidor: Não validado". |
| S7 | **RLS / grants** | `supabase/migrations/0002_rls.sql:50-65` (RLS em 15 tabelas), `101-124` (dono), `228-255` (view pública), `264-313` (grants mínimos) | Depende de `0001_initial.sql`; validação com 2 usuários só local (`PR-UNICO.md:104`) | **Draft** | Incluir em S5/S6. Revisar a view conforme S5; não promover "fundação" a "pronto" sem execução real (`MATRIZ-ENTREGA.md:49`). |
| S8 | **Aliases i18n** | `src/i18n/aliases.js:4-19` — apenas **11** chaves; `src/i18n/index.js:10,170` usa `resolveKey`; `origin/main` tem `src/i18n/i18n.js`+`strings.js` (contrato `t(lang,key)` / `onair-idioma-v1`); `strings.js` diverge 157+/379-; `technical-audit.md:31,65` (A08/C13) | Decisão do Wesley sobre dicionário oficial e storage | **Draft** | Não portar sozinho: 11 aliases não resolvem a dualidade de contratos. Aguardar `docs/contratos/i18n-unificacao.md`; se portado, apenas como adaptador explícito, nunca apagando o contrato da main. |
| S9 | **Supply chain (CI + SDK)** | `.github/workflows/pages-supabase.yml:35,38,58,78` — `actions/*@v4/v3` por tag, sem pin SHA e sem Dependabot; `src/config/supabase.js:21` — jsDelivr `@2.45.4/+esm` sem SRI; `package.json` — sem dependências/lockfile (superfície pequena) | Decisão de infra + possibilidade de auto-hospedar SDK | **Draft** | Pinar actions por SHA, habilitar Dependabot, auto-hospedar o SDK (resolve também S1). Workflow é manual e com aprovação (`:3-5,63-70`) — bom; manter. |
| S10 | **CORS `*` nas Edge Functions** | `start-run/index.ts:16-19`, `submit-run/index.ts:45-48`; JWT validado, sem cookies (A05) | Allowlist de origem depende de decisão de frontend oficial | **Draft** | Não rotular como vulnerabilidade confirmada. Se houver frontend próprio: allowlist + `Vary: Origin`. |
| S11 | **Segredos / config pública** | `.env.local` **não versionado** (`.gitignore:25`); `supabase-config.js` versionado com `window.ONAIR_SUPABASE = null`; `supabase-boot.js:15-19` recusa `service_role`/`sb_secret_*`/`sbp_*`; `supabase/.temp/.../docker.env` ignorado (`supabase/.gitignore:3`) | Nenhuma credencial real exposta | **ALREADY_IN_MAIN** (política) / **INTERNAL_ONLY** (artefatos locais) | Manter `.env.*` ignorado e `supabase-config.js` nulo. **Nunca** portar `.env.local`, `docker.env` local nem arquivos de config gerados no runner. |

**Leitura para o orquestrador:** o PR de segurança verdadeiramente independente é pequeno: **S1 (1 linha) + S2 (módulo + 2 linhas) + S4-teste + S3-schema (sem editor)**. O bloco **S5/S6/S7** é indivisível e é fundação online, não "correção de segurança isolada": exige ao menos 0001–0006, functions, bundle `_shared` e a correção da view em `0002`. S8/S9/S10 dependem de decisão do Wesley.

---

## 2. Referências 3D em arquivos que seriam portados — limpeza exata

`index.html`, `src/ui/app.js`, `src/ui/home.js`, `src/ui/route.js`, `simulador-corte/`, `operacao/` e `supabase/functions/**` **não contêm referências 3D** (verificado por grep). As referências abaixo estão em arquivos que, de outro modo, entrariam em PRs não-3D (navegação, ferramentas contextuais, painel "Simuladores", documentação de entrega).

### 2.1 Arquivos a limpar (linhas exatas)

| Arquivo | Linhas | O que remover | Classificação |
|---|---|---|---|
| `src/ui/extras.js` | `23` | `import { mountScene3d } from './scene3d.js';` | **EXCLUDED_3D** |
| `src/ui/extras.js` | `24` | `import { createSceneState, syncFrom2D } from '../data/scene-state.js';` | **EXCLUDED_3D** |
| `src/ui/extras.js` | `25` | `import { mountStadium3d } from './stadium3d.js';` | **EXCLUDED_3D** |
| `src/ui/extras.js` | `27` | `import { mountStudio3d } from './studio3d.js';` | **EXCLUDED_3D** |
| `src/ui/extras.js` | `92` | chave `bEstadio3d` no mapa de agrupamento "Simuladores" | **EXCLUDED_3D** |
| `src/ui/extras.js` | `95` | chaves `bCena3d`, `bEstudio3d` no mapa "Montagem" | **EXCLUDED_3D** |
| `src/ui/extras.js` | `266-267` | entradas `ambiente3d`, `estudio3d` no mapa de ações | **EXCLUDED_3D** |
| `src/ui/extras.js` | `284-290` | função `openStudio3d()` inteira | **EXCLUDED_3D** |
| `src/ui/extras.js` | `292-298` | função `openStadium3d()` inteira | **EXCLUDED_3D** |
| `src/ui/extras.js` | `300-306` | função `openScene3d()` inteira | **EXCLUDED_3D** |
| `src/ui/extras.js` | `360-362` | `addButton('bEstadio3d', ...)`, `addButton('bCena3d', ...)`, `addButton('bEstudio3d', ...)` — botões **órfãos**: não existem em `index.html` | **EXCLUDED_3D** |
| `src/ui/context-tools.js` | `15` | remover `'ambiente3d', 'estudio3d'` do array de `montagem` | **EXCLUDED_3D** |
| `src/ui/context-tools.js` | `43-44` | entradas `ambiente3d` (→ `scene3d.js`) e `estudio3d` (→ `studio3d.js`) | **EXCLUDED_3D** |
| `tests/context-tools.test.mjs` | `93` | atualizar expectativa `montagem: [...'ambiente3d','estudio3d']` | **EXCLUDED_3D** |
| `docs/entrega/PR-UNICO.md` | `144` | remover linha "Base 3D híbrida em WebGL2 … estádio e estúdio … fallback 2D" se o documento for portado | **EXCLUDED_3D** |
| `docs/auditoria/classificacao-pendencias.md` | `54` | remover menção a "fundação 3D WebGL2, estádio e estúdio de podcast" | **EXCLUDED_3D** |

**Grau de acoplamento:** as únicas conexões entre o núcleo 2D e o 3D são os imports de `extras.js`/`context-tools.js` acima. `src/data/saves.js` e `src/engine/graph.js` **não** importam `scene-state.js`; portar saves/motor não arrasta 3D.

### 2.2 Arquivos dedicados 3D — não portar em nenhum PR não-3D

| Arquivo(s) | Classificação |
|---|---|
| `src/ui/scene3d.js`, `src/ui/studio3d.js`, `src/ui/studio3d.css`, `src/ui/stadium3d.js`, `src/ui/stadium3d.css` | **EXCLUDED_3D** |
| `src/data/scene-state.js`, `src/data/studio-layout.js`, `src/data/sports-3d-adapter.js` | **EXCLUDED_3D** |
| `tests/studio3d.test.mjs`, `tests/sports-3d-adapter.test.mjs`, `tests/e2e/qa_scene3d.py`, `tests/e2e/qa_studio3d.py`, `tests/e2e/qa_stadium3d.py` | **EXCLUDED_3D** |
| `docs/auditoria/avaliacao-3d.md`, `docs/entrega/estudio-3d.md`, `docs/entrega/estadio-3d.md` | **EXCLUDED_3D** |
| `homologacao/evidencias/scene3d-*.png` (3), `studio3d-*.png` (6), `stadium3d-*.png` (4) | **EXCLUDED_3D** + **INTERNAL_ONLY** (evidências) |

Nota: `avaliacao-3d.md:69-71,178-201` declara explicitamente que `vendor/3d/` não existe e que nenhuma biblioteca 3D foi vendida; não há risco de supply chain 3D, apenas de escopo.

---

## 3. Arquivos internos que NÃO devem entrar no PR

Todos os itens abaixo estão **versionados** (`git ls-files`) nesta branch, portanto entrariam num PR feito por diff direto. Os arquivos de runtime/pid/logs/ZIP já são ignorados, mas existem no disco — conferir antes de empacotar.

| Alvo | Evidência | Classificação | Recomendação |
|---|---|---|---|
| `tools/autonomy/` (11 arquivos versionados: `README.md`, `agent-mock.ps1`, `config.example.json`, `config.opencode.example.json`, `resume-prompt.md`, `resume-supervisor-run.md`, `start.ps1`, `status.ps1`, `stop.ps1`, `supervisor.ps1`, `test-supervisor.ps1`) | `git ls-tree -r HEAD -- tools/autonomy` | **INTERNAL_ONLY** | Não portar. Exemplos de config também ficam fora: são ferramenta de automação local do Eddy, não do jogo. |
| `tools/autonomy/config.json`, `state.json`, `config.supervisor-run.json`, `supervisor.pid`, `logs/*.log`, `.test/**` (session/backlogs/checkpoints) | `.gitignore:5-12,28`; `git check-ignore -v` confirmou `config.json`, `state.json` | **INTERNAL_ONLY** | Ignorados; nunca `git add -f`. Podem conter comandos/paths locais. |
| `homologacao/` (138 arquivos versionados) — `backlog.json`, `checkpoint.json`, `data.json`, `issues.json`, `qa-results.json`, `quality-backlog.json`, `index.html`, `style.css`, 130+ em `evidencias/` | `git ls-tree -r HEAD -- homologacao` | **INTERNAL_ONLY** | Portal/evidências de homologação. Não portar. Já gerou 41 arquivos modificados no `git status` atual (screenshots), sinal de que é artefato vivo. |
| `homologacao/.test/**`, `server.pid`, `server.port` | `.gitignore:13,16-17` | **INTERNAL_ONLY** | Ignorados. |
| `RELATORIO-FINAL.md` (13,7 KB, versionado) | `git ls-tree HEAD -- RELATORIO-FINAL.md` | **INTERNAL_ONLY** | Relatório interno da branch; `PR-UNICO.md:123` o cita como guia de revisão, mas não é documento público. |
| `docs/contratos/expansao-catalogo-fases-checkpoint.md`, `tools/assets-missing.json`, `tools/homologacao/update-backlog.mjs` | `git ls-tree -r HEAD` | **INTERNAL_ONLY** | Checkpoint/lista de pendências/ferramenta de backlog. |
| `docs/qa/lote1/*.png` (4 screenshots versionados) | `git ls-tree -r HEAD -- docs/qa` | **INTERNAL_ONLY** | Evidência de QA, não asset do jogo. |
| `release-homologacao/OnAirSimulator-Homologacao.zip` + diretório extraído | `.gitignore:18`; arquivo presente com **46.793.471 bytes** (~44,6 MB; `PR-UNICO.md:137` diz 15,9 MB — desatualizado) | **INTERNAL_ONLY** | Nunca versionar; contém cópia inteira do projeto, inclusive `RELATORIO-FINAL.md` e evidências. |
| `.env.local` (398 bytes), `supabase/.temp/start-secrets/.../docker.env`, `supabase/.branches/_current_branch` | `.gitignore:24-26`; `supabase/.gitignore:2-3`; `git check-ignore -v` confirmou | **INTERNAL_ONLY** | Chaves demo do Supabase local e estado do CLI. Nenhuma é versionada; manter assim. |
| `tests/e2e/__pycache__/*.pyc`, `tools/covers/__pycache__`, `homologacao/evidencias/*.txt` (dumps locais) | `.gitignore:14-15` para pycache | **INTERNAL_ONLY** | Não portar dumps (`banco-local.txt`, `supabase-local.txt`) — podem conter dados de ambiente. |

**Regra prática para quem montar o PR:** gerar a lista de arquivos com `git diff --name-only origin/main HEAD -- <escopo>` e filtrar explicitamente os prefixos `tools/autonomy/`, `homologacao/`, `docs/qa/`, `release-homologacao/`, mais `RELATORIO-FINAL.md`, `*.zip`, `*.log`, `*.pid`, `.env*`, `checkpoint*`, `backlog*`, `qa-results*`.

---

## 4. Procedência e licenças dos assets que seriam incluídos

| Asset | Evidência | Risco | Classificação / recomendação |
|---|---|---|---|
| Ícones `assets/icons/{video,tv,audio,sem-fio,hdmi,iluminacao}/**` | `assets/icons/README.md:21` — folhas criadas por Eddy Sangalli; marcas apagadas ("α" da mirrorless, logo da stage box) | Obra derivada de imagem de terceiro (marca removida ≠ autoria automaticamente livre) | **Draft** — obter autorização/registro de procedência do autor antes de redistribution pública. |
| Ícones `assets/icons/{computadores,rede,energia,equipe}/**` | `assets/icons/README.md:22` — gerados com **ElevenLabs gpt-image-2, plano gratuito, uso não comercial**, com crédito | Termos do plano gratuito proibem uso comercial; site é gratuito, mas LICENSE não concede uso | **Draft** — substituir por arte própria/licenciada ou confirmar com Wesley/ElevenLabs; manter crédito. |
| Vozes `assets/voz/{pt,en,es}/*.mp3` (60 arquivos) | `assets/voz/README.md:19-25` — ElevenLabs `eleven_v4`, **plano gratuito, uso não comercial** | Mesmo conflito acima; voz é asset central do simulador de corte | **Draft** — não portar sem decisão de licença; alternativa: `speechSynthesis` (já é fallback em `voz/README.md:17`). |
| Capas `assets/covers/*.webp` (61) | `tools/covers/generate.py:1-12` — geradas deterministicamente com PIL a partir dos módulos do jogo, sem fotos/marcas externas | Baixo: código próprio e saída determinística | **PR normal** — manter `tools/covers/generate.py` e o registro de procedência. |
| Arte de equipamentos | `src/data/equipment-art.js` — mapa `gerado/*` **totalmente sobrescrito** por `OVERRIDES` (verificado: 329 entradas, **0** apontando para `gerado/`); `tools/assets/generate_equipment_art.py:1-5` diz "substitui o gerador provisório"; `docs/auditoria/assets-visual.md:7-9,29` | Sem arte divergente nem fallback quebrado; mas `commits` passados podem ter usado arte gerada | **PR normal** com ressalva documental — rever histórico dos 253 itens novos antes de afirmar "arte própria" no PR. |
| Marca (`assets/brand/**`), fontes Barlow via Google Fonts | `index.html:9-12,28-29`; `LICENSE:1-9` | Logo própria; fontes sob licença externa carregadas por CDN (ver S1/S9) | **PR normal** — manter atribuição; self-host das fontes eliminaria dependência de rede. |
| Licença do repositório | `LICENSE:1-18`: todos os direitos reservados, **nenhuma licença de uso/cópia/distribuição**; `README.md:30,105` chama o jogo "gratuito e de código aberto" | Contradição documental; "código aberto" não é o que a LICENSE concede | **Draft** — alinhar README e LICENSE antes de qualquer PR público; não adicionar licença OSS sem autorização do Wesley. |

**Conclusão de licenças:** os assets com procedência problemática são **vozes ElevenLabs e 4 categorias de ícones** (planos gratuitos não-comerciais). Isso não bloqueia o PR de segurança (que é só código), mas bloqueia a portação de `assets/**` para um repositório público/comercial sem decisão do Wesley.

---

## 5. Plano de PR recomendado (síntese)

1. **PR de segurança (enxuto)** — `index.html:27` (CSP), `src/data/saves.js` + `src/ui/app.js:38,152`, `src/data/scenario-schema.js` + testes, `tests/security-local.test.mjs`. Classificação: itens S1–S4. Sem assets, sem 3D, sem `homologacao/`.
2. **PR de fundação online (Draft obrigatório)** — `supabase/migrations/0001..0006`, `supabase/functions/**` + `_shared` bundle, `supabase/tests/**`, `src/services/**`, `src/config/**`, `docs/online/**`. Corrigir a view em `0002:235-255` antes; validar com Supabase local (2 usuários/anon, concorrência `security-0006-run.mjs`). Itens S5–S7, S9, S10.
3. **PR de i18n (Draft)** — aguardar decisão sobre `src/i18n/i18n.js` (main) vs `src/i18n/index.js` (branch); aliases sozinhos não resolvem (S8).
4. **Fora de PR** — todo o inventário da seção 3 e todo o inventário 3D da seção 2.2.

**Verificação mínima antes de abrir qualquer PR:** `npm test`; `node --test tests/security-local.test.mjs` (e a variante com `ONAIR_SECURITY_PLAYWRIGHT=1`); reexecutar o cálculo do hash CSP se `index.html:31-32` mudar; `git diff --check`; revisar `git diff --name-only origin/main HEAD` contra os filtros da seção 3.
