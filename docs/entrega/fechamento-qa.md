# Fechamento Frente B — QAS com falha

## Escopo e materialização

- Repositório: `D:\DRIVE\IA\antigravity\OnAir\OnAirSimulator` (clone isolado em
  `C:/Users/eddyr/AppData/Local/Temp/opencode/closeup/b/OnAirSimulator`).
- Árvore combinada testada (app): `2aaa12122a5834db565106a1b15029e9e456660e` (`integra`, 580/580 Node).
- Base do branch de entrega: `origin/main` = `8523b0bd4af7b0808474dd9f73b0ec959ae40ba4`.
- Branch de entrega: **`eddy/pr-qa-final`**, criada também no repositório central por Git plumbing
  (hash-object/commit-tree), **sem push**. SHA canônico: `git rev-parse eddy/pr-qa-final` no repo central.
- Materialização: worktree `C:/.../closeup/b/verify-combined` em `2aaa121`, com os 7 QAs corrigidos
  copiados do branch; servidor estático `python -m http.server 61952 --bind 127.0.0.1` servindo essa árvore.
- Cada QA foi executado com `QA_PORT=61952 python tests/e2e/<qa>.py`. Resultados isolados = um processo
  por QA; resultados combinados = os 7 QAs em sequência na mesma sessão/servidor.
- Logs brutos: `C:/Users/eddyr/AppData/Local/Temp/opencode/closeup/b/resultados/final-isolado/` e
  `.../final-combinado/`.

## Resultado consolidado

| QA | Falha original (reprodução) | Causa comprovada | Correção (asserção preservada) | Isolado | Combinado | SHA testado |
|---|---|---|---|---|---|---|
| `qa_v02_cartas` | `subprocess.CalledProcessError` na importação; Node: `ERR_UNSUPPORTED_ESM_URL_SCHEME`, `Received protocol 'c:'`, antes de qualquer `OK` | **Ambiente/teste**: `ROOT` absoluto Windows interpolado em `import ... from 'C:\\...'`; ESM do Node exige `file://` | `ROOT_URI = Path(ROOT).as_uri()` em todos os imports Node; stdout UTF-8 | **100/100 OK** (exit 0) | **100/100 OK** (exit 0) | app `2aaa121` / QAs = conteúdo da branch central |
| `qa_v02_fase4` | Mesmo `CalledProcessError`/`ERR_UNSUPPORTED_ESM_URL_SCHEME` | **Ambiente/teste**: mesmo path absoluto; depois expostos `UnicodeDecodeError` em `read_text()` cp1252, `NCARDS` por regex (7 vs 49) e sobreposição de cards | `ROOT_URI`; `read_text(encoding='utf-8')`; `NCARDS` lido de `BRIEFINGS+UPCOMING` via Node; espaçamento de linha da grade 340→420 px (card `mesa-som` mede 407 px) | **43/44 OK** (1 falha de app, abaixo) | **43/44 OK** (idêntico) | app `2aaa121` / QAs = conteúdo da branch central |
| `qa_v02_fases` | Mesmo `CalledProcessError`/`ERR_UNSUPPORTED_ESM_URL_SCHEME` | **Ambiente/teste**: mesmo path; depois onboarding trocando a bancada no cenário de migração e ordem de `move_card` deixando o cabeçalho do amp coberto | `ROOT_URI`; stdout UTF-8; `dismiss_onboarding()` com clique real em `#tutExit`/botão de fechar B1; mesa/amp posicionados antes dos microfones; `sys.exit` conforme `RESULTS` | **60/64 OK** (4 falhas de app, abaixo) | **60/64 OK** (idêntico) | app `2aaa121` / QAs = conteúdo da branch central |
| `qa_v02_fases_f5_f7` | Mesmo `CalledProcessError`/`ERR_UNSUPPORTED_ESM_URL_SCHEME` | **Ambiente/teste**: mesmo path; expecting literal 8 cards quando os dados publicam 49 | `ROOT_URI`; stdout UTF-8; `N_CARDS`, índice e `minLevel` de F8 derivados de `BRIEFINGS` (49 cards, F8 índice 9, `minLevel=8`) | **158/158 OK** (exit 0) | **158/158 OK** (exit 0) | app `2aaa121` / QAs = conteúdo da branch central |
| `qa_v03` | Mesmo `CalledProcessError`/`ERR_UNSUPPORTED_ESM_URL_SCHEME` | **Ambiente/teste**: mesmo path; onboarding automático em carreira nova trocava a bancada e o painel do tutorial interceptava cliques no cenário touch | `ROOT_URI`; stdout UTF-8; `dismiss_onboarding()` em `pick_f1()` e no cenário 1b (toque), sempre por clique real | **58/60 OK** (2 falhas de app, abaixo) | **58/60 OK** (idêntico) | app `2aaa121` / QAs = conteúdo da branch central |
| `qa_equipment_slots` | `FALHA camera incompleta mostra 3 slots [2]` e `TimeoutError` em `.first.click()`: `<img ... camera-mirrorless.webp>` de `mirror#1` intercepta ponteiro | **Teste**: `slots.first` selecionava `cam#1` (2 slots, sobreposto por `mirror#1`), não a câmera recém-adicionada (`cam-mirrorless#12`, 3 slots) | Alvo passa a ser `#board .dev[data-uid^="cam-mirrorless#"] .eq-slots`; `expect(...).to_have_count(3)`; clique real no slot; `wait_for_function` para `eq-slot.filled >= 1` (sem sleep) | **5/5 OK** (exit 0) | **5/5 OK** (exit 0) | app `2aaa121` / QAs = conteúdo da branch central |
| `qa_tutorial` | `FALHA painel do instrutor abre` + `TimeoutError: Locator.inner_text ... waiting for #onair-tutorial` (30 s) | **Teste**: `career-onboarding.js` abre o tutorial 250 ms após `[data-play]` em carreira nova; o clique no item do hub **alternava** (fechava) o painel; `before` era capturado já dentro da campanha do tutorial | Espera condição observável (painel aberto **ou** `onair-onboarding-v1` gravado); não clica no item quando já aberto; `Escape` fecha só o menu do hub; baseline da bancada capturado antes do onboarding; `expect` para prontidão, sem sleeps | **10/10 OK** (exit 0) | **10/10 OK** (exit 0) | app `2aaa121` / QAs = conteúdo da branch central |

## Evidências de reprodução

1. **Falha Node (5 QAs)** — reproduzida com `QA_PORT=61951` na árvore `2aaa121`:
   `ERR_UNSUPPORTED_ESM_URL_SCHEME: Only URLs with a scheme in: file, data, and node are supported ...
   Received protocol 'c:'` → `subprocess.CalledProcessError` em `qa_v02_cartas.py:24/30`,
   `qa_v02_fase4.py:38`, `qa_v02_fases.py:36`, `qa_v02_fases_f5_f7.py:33`, `qa_v03.py:38`.
   Diagnóstico: Windows + Node 22; `ROOT = C:\...` dentro de `import {x} from '...'` é interpretado como esquema `c:`.
2. **Equipment slots** — reproduzido: `slots.first` resolvia `cam#1` com 2 slots; o log do Playwright mostrava
   `<img class="art" ... camera-mirrorless.webp> from <div class="dev off" data-uid="mirror#1"> subtree intercepts pointer events`.
   Inspeção do DOM: `cam#1` em (524,84) 210×209 e `mirror#1` em (524,254) 210×215; `cam-mirrorless#12`
   em (523,667) com 3 slots e `elementFromPoint` no próprio botão. Após mirar esse card, o clique real preencheu 1 slot.
3. **Tutorial** — reproduzido: painel `#onair-tutorial` já presente após `[data-play=f1-forum]`; o clique em
   `#formationMenu [data-formation=tutorial]` o removia (`open()` alterna). `career-onboarding.js:46-49` agenda
   `maybeStart` por 250 ms; `app.js:197-203` troca `S` pela bancada do tutorial; `app.js:208-213` restaura no exit.
   Diagnosticado com `diag_tutorial3.py`: `apos data-play panel=1 ... Energia primeiro / Passo 1 de 8`.
4. **Achados secundários após correção do import**: `UnicodeEncodeError: 'charmap' codec ... '\u2192'` ao imprimir
   logs; `UnicodeDecodeError ... cp1252` em `qa_v02_fase4.py:169` (`read_text()`); 49 cards vs literais 7/8;
   `mesa-som#27` (y=1040, altura 407) sobreposto por `mic-amb#35` (y=1380) com passo de linha 340;
   `AssertionError: cabeçalho de amp-fone#4 todo coberto` (mic-fio#5 cobria todo o cabeçalho).

## Regressão de aplicação remanescente (não corrigida — fora da autorização desta frente)

Em viewport 390×844, o cabeçalho `.top` tem `scrollWidth=413` e `clientWidth=390`, e o rótulo interno do botão
do hub de formação termina em x=413 (`fora:SPAN.lbl 357-413 Formação`; `document.documentElement.scrollWidth=413`).
O botão `#bFormacao` foi introduzido por `src/ui/formation-hub.js` e não é acomodado pelo CSS responsivo atual.
Evidência reproduzida em `diag_header.py` (executado contra `2aaa121`) e nas falhas:

- `qa_v02_fase4`: `FALHA 7. celular: cabeçalho cabe numa linha [[413, 390, 60]]`
- `qa_v02_fases`: `FALHA 7. celular: cabeçalho numa linha [... sw=413 cw=390 ...]` e `FALHA 7. celular f1/f2/f3: cabeçalho cabe [[413, 390, 60]]`
- `qa_v03`: `FALHA 7. cabeçalho sem nada fora da tela [fora:SPAN.lbl 357-413 Formação]` e `FALHA 7. página sem rolagem horizontal [413]`

Classificação: **regressão de aplicação (layout mobile)**, não teste, não ambiente. As asserções foram mantidas
inteiras — nenhuma foi relaxada, removida ou substituída por injeção. Correção deve ser feita por frente de UI
(por exemplo, recolher rótulos do cabeçalho em ≤390 px), com revalidação destes QAs.

## Entrega

- Branch: `eddy/pr-qa-final` (base `origin/main`; conteúdo transplantado para o repositório central
  via `hash-object -w` + `commit-tree` + `update-ref`; **sem push**).
- SHA da branch no repositório central: `git rev-parse eddy/pr-qa-final`.
- SHA da árvore da aplicação/materialização testada: `2aaa12122a5834db565106a1b15029e9e456660e`.
- Os QAs foram executados no clone isolado em `C:/.../closeup/b/`; os arquivos testados são os mesmos
  blobs agora presentes na branch central.
- Nenhuma alteração em `main`, branches alheias, código de aplicação, push, merge ou deploy.
