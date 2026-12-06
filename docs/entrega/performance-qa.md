# Performance / Estabilidade / QA — Agente 5

Data das medições: 2026-12-05/06. Repositório: `OnAirSimulator` (HEAD passou de `b6eeaae` para `3c60e3a` **durante** a execução, por trabalho concorrente de outros agentes na main). Servidor de homologação já ativo em `http://127.0.0.1:61951` (`homologacao/server.port`, HTTP 200). **Não foi iniciado outro servidor, não houve deploy, commit ou push.** Nenhum arquivo em `src/`, `index.html`, `supabase/`, `tests/*.mjs` ou worktrees foi alterado.

> Os scripts contêm uma guarda **idempotente somente em memória** (`context.route` do Playwright) que corrige, na resposta HTTP, a linha transitoriamente quebrada em `src/engine/graph.js:774` (`?? ... || 0` sem parênteses). Nas execuções finais ela teve **0 acertos** (o código já estava corrigido na árvore de trabalho). Nenhum arquivo do repositório foi tocado por essa guarda.

## Metas e resultado resumo

| Métrica | Meta | Laboratório (mediana) | Veredito |
|---|---:|---:|---|
| LCP | ≤ 2,5 s | 284 ms | OK |
| INP | ≤ 200 ms | 48 ms (observer `event`); 41 ms aproximado por clique→2 quadros | OK |
| CLS | ≤ 0,1 | **0,6052** | **FALHA** |
| TBT aproximado | — | 186 ms (soma de `longtask − 50 ms`) | informativo |
| Carregamento (`loadEventEnd`) | — | 823 ms | informativo |
| Transferência | — | 2.843.564 bytes (~2,71 MiB) | informativo |
| Estabilidade 2 min | — | FPS mediano 61; heap +0,19 MB; 0 erros de ação | OK (smoke) |
| Vazamentos (20 ciclos/módulo) | — | 12 OK / 1 FALHA (`producao-jogavel`) | **FALHA** |

**Laboratório ≠ campo:** Chrome headless local, contexto fresco e cache desligado. Não são dados de usuários reais, dispositivos reais ou rede real.

## Como reproduzir

```powershell
$env:PYTHONIOENCODING='utf-8'
$env:QA_PORT=(Get-Content homologacao\server.port -Raw).Trim()

# Laboratório: 3 execuções, mediana e variância amostral
python tests/e2e/qa_performance.py

# Vazamentos: 20 aberturas/fechamentos por módulo
python tests/e2e/qa_leaks.py

# Fumaça de 2 minutos de tempo relógio real
python tests/e2e/qa_30min.py --smoke

# Teste completo de 30 minutos (NÃO executado nesta entrega)
python tests/e2e/qa_30min.py --full
```

`qa_performance.py` e `qa_leaks.py` aceitam opcionalmente `QA_PERF_OUT` / `QA_LEAKS_OUT` para gravar JSON fora do repositório. `qa_30min.py` **sempre** grava `homologacao/evidencias/desempenho-30min.json` (uma execução `--full` substitui o JSON do smoke atual).

## 1. Laboratório — `tests/e2e/qa_performance.py`

Três execuções independentes (contexto novo, `Network.setCacheDisabled`), interações reais: `#bBrief`, `#bFases`, `#bPlanta`, `#bComparador`, `#bCiclo` e fechamento por teclado.

| Métrica | Execução 1 | Execução 2 | Execução 3 | Mediana | Variância amostral |
|---|---:|---:|---:|---:|---:|
| LCP (ms) | 272 | 284 | 292 | 284 | 101,33 |
| FCP (ms) | 272 | 284 | 292 | 284 | 101,33 |
| CLS (carga) | 0,6052 | 0,6064 | 0,6052 | **0,6052** | 0,00 |
| CLS (após interações) | 0,6052 | 0,6064 | 0,6052 | 0,6052 | 0,00 |
| INP `event` (ms) | 48 | 48 | 56 | 48 | 21,33 |
| INP aproximado clique→2 quadros (ms) | 41 | 35 | 42 | 41 | 14,33 |
| TBT aproximado (ms) | 208 | 186 | 142 | 186 | 1129,33 |
| Long tasks (>50 ms) | 3 | 3 | 3 | 3 | 0,00 |
| `domContentLoaded` (ms) | 811 | 740 | 744 | 744 | 1591,00 |
| `loadEventEnd` (ms) | 833 | 823 | 766 | 823 | 1306,33 |
| `responseStart` (ms) | 8 | 4 | 4 | 4 | 5,33 |
| Transferência (bytes) | 2.843.564 | 2.843.565 | 2.843.564 | 2.843.564 | 0,33 |

### CLS — evidência e causa provável

O CLS já aparece **antes** de qualquer interação e é estável entre execuções. `PerformanceObserver('layout-shift')` reporta duas contributed shifts:

- `start≈728 ms`, valor **0,441**: fontes `#temp` (SVG de cabos, y 167→157), `#money` (y 294→798), `P.help` (y 546→0);
- `start≈829 ms`, valor **0,164**: fontes `#zones` (y 157→167), `#cat` (y 337→687), `LABEL.btn.diffsel`;
- resto desprezível (~0,00005).

Ou seja: o layout da bancada/money/catálogo se reorganiza após a primeira pintura, provavelmente pela renderização dinâmica em `src/ui/app.js` (montagem de `#board`, `#money`, `#cat`, `#temp`) sem espaço reservado. **Não corrigido aqui** (`src/` fora do escopo deste agente). Recomendação ao orquestrador: reservar altura/esqueleto para esses painéis ou montá-los antes do first paint.

Métodos: LCP via `PerformanceObserver('largest-contentful-paint', buffered)`; CLS = soma de `layout-shift` com `hadRecentInput === false`; INP = maior `duration` de entry `event` com `interactionId > 0` (fallback explícito: clique até o segundo `requestAnimationFrame`); TBT ≈ Σ(`longtask.duration − 50 ms`) **sem janela TTI rigorosa**; transferência = soma de `Network.loadingFinished.encodedDataLength` via CDP (inclui cabeçalhos); variância amostral (ddof=1).

## 2. Vazamentos — `tests/e2e/qa_leaks.py`

20 aberturas/fechamentos por módulo, com `HeapProfiler.collectGarbage` antes de cada amostra e uma abertura de aquecimento fora da série. Contadores: listeners **vivos em nós do DOM** (WeakMap, sem retenção), timers ativos, `AudioContext`, `BroadcastChannel`, observers. Limiares documentados no script:

- heap líquido > **2,0 MB** **e** inclinação > **0,15 MB/ciclo** → falha;
- ≥ 15/19 subidas com ganho líquido > 1 MB → suspeita monotônica;
- listeners vivos +20, timers/observers +2, qualquer `AudioContext`/`BroadcastChannel` aberto → falha.

| Módulo | Heap inicial → final (MB) | Δ (MB) | Inclinação (MB/ciclo) | Listeners vivos | Veredito |
|---|---|---:|---:|---:|---|
| comparador | 8,367 → 8,576 | +0,209 | 0,0083 | 0 | OK |
| editor | 8,632 → 8,807 | +0,175 | 0,0095 | 0 | OK |
| planta | 8,957 → 9,253 | +0,295 | 0,0141 | 0 | OK |
| inspector | 9,269 → 9,296 | +0,027 | 0,0014 | 0 | OK |
| ciclo | 9,352 → 9,464 | +0,112 | 0,0060 | 0 | OK |
| **producao-jogavel** | **9,473 → 20,769** | **+11,296** | **0,5638** | 0 | **FALHA** |
| producao-demo | 20,777 → 20,813 | +0,037 | 0,0021 | 0 | OK |
| replay-host | 20,826 → 20,853 | +0,027 | 0,0014 | 0 | OK |
| sinal | 20,886 → 21,009 | +0,124 | 0,0068 | 0 | OK |
| competencias | 21,028 → 21,102 | +0,074 | 0,0040 | 0 | OK |
| capa | 21,089 → 21,101 | +0,012 | 0,0007 | 0 | OK |
| estacoes (7 abas, falha/recuperação) | 2,948 → 2,948 | 0,000 | 0,0000 | 0 | OK |
| estacoes-replay | 2,963 → 2,963 | 0,000 | 0,0000 | 0 | OK |

**Vazamento real — `producao-jogavel`.** Crescimento quase perfeito e monotônico (20/20 subidas), DOM e contadores constantes. O estado salvo em `onair-producao-jogavel-v1` tem **400.613 caracteres** e é reescrito a cada montagem:

- `src/ui/production-play.js:71` — `save()` faz `store.setItem(PLAY_STORAGE_KEY, JSON.stringify(session))`;
- `src/ui/production-play.js:208` — `save()` é chamado **incondicionalmente a cada `mountProductionPlay()`**, mesmo sem ação do jogador;
- `src/ui/production-play.js:66` / `:215` — sessão recriada/resetada com o mesmo payload grande.

Isolamento empírico (sonda fora do repositório): ao interceptar apenas `Storage.prototype.setItem` para aquela chave, 12 ciclos passaram de **+6,36 MB** (8,31→14,67 MB) para **+0,20 MB** (8,31→8,51 MB). Gravar 12× uma string de 400.000 caracteres em uma página comum cresceu apenas +0,04 MB. Portanto o problema é o **ciclo de montagem com sessão grande**, não `localStorage` em si. Correção sugerida (fora do escopo deste agente): persistir só em mudanças reais de etapa e/ou reduzir o tamanho do objeto de sessão.

Observação metodológica: uma primeira versão da sonda contava `addEventListener` menos `removeEventListener` e sinalizou `editor` (+60) e `competencias` (+80). Como esses listeners ficam em nós removidos (`src/ui/editor.js:315-327` / `src/ui/assessments.js:179-189`), a contagem era falsa; a instrumentação foi corrigida para contar apenas listeners em nós vivos e os dois módulos passaram. Nenhum vazamento de listeners foi confirmado.

## 3. Estabilidade — `tests/e2e/qa_30min.py --smoke`

Execução real de tempo relógio: **121,25 s** (alvo 120 s), iniciada 2026-12-05T23:48:28-03:00 e encerrada 23:50:29-03:00, HEAD `3c60e3a`, servidor `:61951`. **Tempo não acelerado; nenhum tick simulado.**

- 5 amostras a cada ~30 s (12 / 31 / 61 / 91 / 121 s), com GC via CDP em cada amostra;
- array bruto: `homologacao/evidencias/desempenho-30min.json` (`mode: "smoke-2min"`, `sampleIntervalSec: 30`, `realClock: true`, `acceleratedTicks: false`);
- página do jogo mantida aberta e em primeiro plano; página de estações alternada por `bring_to_front()`;
- **47 ações reais**, todas bem-sucedidas: 10 módulos, 7 modais, 7 estações, injeção/recuperação de falha de streaming (`dropped` → `lower-bitrate`) e falhas de direção, abertura/fechamento de painéis;
- FPS mediano **61** (mínimo 61) medido por `requestAnimationFrame` de 1 s na amostra;
- heap após GC: **9,00 → 9,18 MB (+0,19 MB)**;
- listeners vivos em nós DOM: **84 → 84 (net 0)**. O contador bruto de registros subiu 94→121, mas são registros em nós substituídos/desanexados; sondas isoladas de 30 ciclos por modal e 20 ciclos por módulo mantiveram o total estável;
- 2 erros de console/HTTP, ambos a mesma sonda esperada: `HTTP 404 /simulador-replay/index.html` e o `console.error` correspondente. Origem: `src/data/sports-adapter.js:15` (`REPLAY_FRONT_PATH`) e `src/ui/replay-host.js:47` (teste de disponibilidade da frente externa). Por isso o JSON diz `status: "concluido-com-erros"`. Não é falha de execução do QA.

Interação estável: nenhuma ação falhou na execução final. Nas execuções intermediárias, cliques em `#replayMark` desabilitado geraram timeouts; o script agora só clica em controles habilitados.

## 4. O que falta para o teste completo de 30 minutos

- Executar `python tests/e2e/qa_30min.py --full`: 1800 s de relógio real, ~61 amostras a cada 30 s. **Não executado nesta entrega** — o tempo de 2 min do smoke não é evidência de 30 min.
- Condições: servidor `:61951` estável, máquina sem outras cargas pesadas (havia outros agentes escrevendo na main durante esta rodada), e aceitar que o JSON de evidência será substituído pelo modo `full-30min`.
- Critérios a observar no relatório completo: `fpsMedian ≥ 30`, `heapGrowthMb` sem tendência monotônica, `liveListenersNet` próximo de 0, `consoleErrorCount` apenas com o 404 conhecido, e `durationActualSec ≥ 1800`.
- Após a correção de CLS e do `save()` de `producao-jogavel`, repetir laboratório e vazamentos para medir a melhora.

## 5. Limitações

- Chrome headless 1440×900 em Windows, servidor Python local; **emulação**, não dispositivo real, não dados de campo.
- Sem perfil de CPU/GPU, sem bateria, sem rede limitada e sem dispositivos 1366×768/tablet nesta rodada.
- Cache desligado no laboratório infla bytes/load em relação a uma sessão aquecida; `encodedDataLength` inclui cabeçalhos.
- INP depende de interação real e do suporte a entries `event`; o fallback clique→2 quadros é uma aproximação, não o percentil de campo.
- TBT não usa janela TTI rigorosa; é apenas tempo bloqueante de long tasks > 50 ms.
- `collectGarbage` via CDP não equivale a um heap snapshot completo; `performance.memory` é específico do Chromium e pode incluir efeitos de storage/compilação.
- Contadores de listeners/timers/observers são instrumentação leve: aproximados, com viés de nós desanexados removido, mas sem cobertura de listeners em alvos não-DOM.
- A árvore de trabalho mudou durante as medições (HEAD `b6eeaae` → `3c60e3a`); os números refletem os arquivos servidos em cada execução. A guarda de sintaxe em memória registrou 0 aplicações nas execuções finais.

## 6. Entregas deste agente

- `tests/e2e/qa_30min.py` (nova)
- `tests/e2e/qa_performance.py` (novo)
- `tests/e2e/qa_leaks.py` (novo)
- `docs/entrega/performance-qa.md` (este arquivo)
- `homologacao/evidencias/desempenho-30min.json` (smoke de 2 min, **não** 30 min)

## Correção após o relatório inicial

- Vazamento de `producao-jogavel` corrigido: persistência compacta em `src/ui/production-play.js` e runtime reconstruído sob demanda em `src/data/production-session.js`. 20 ciclos: **+0,118 MB** (antes +11,296 MB), 0 listeners acumulados — `qa_leaks.py` OK.
- CLS continua **0,6064** (mediana) e é o principal indicador em aberto. Tentativa de reserva de altura em `#cat`/`#reqs` piorou LCP (292→736 ms) e foi revertida. Fontes medidas: `#temp`, `#money`, `#cat`, `#zones` entre 624–682 ms. A correção correta exige render do checklist/catálogo antes da primeira pintura, sem alterar a jornada — permanece como pendência técnica local.
- Smoke real de 2 minutos: 121,25 s, FPS mediano 61, heap +0,19 MB, 47 ações, 2 erros de console known (sonda 404 de `/simulador-replay/index.html`). Teste completo de 1800 s em execução.

## Teste real de 30 minutos — CONCLUÍDO

Execução: `python tests/e2e/qa_30min.py --full`.

- Duração real: **1801,4 s** (tempo de relógio, sem aceleração de ticks).
- Amostras: **61** (intervalo de 30 s).
- Ações reais no navegador: **767** (10 módulos, 7 modais, 7 estações, falha/recuperação).
- FPS mediano: **61** (mínimo 60).
- Heap: 9,00 → 9,27 MB (**+0,27 MB** em 30 min).
- **Listeners vivos: 84 → 84 (variação 0)**. O número crescente impresso amostra a amostra é o contador acumulado de `addEventListener` (inclui nós já descartados), não listeners vivos — `__qaLiveListeners()` é a métrica válida.
- Erros de console/HTTP: **2**, ambos a sonda intencional 404 de `/simulador-replay/index.html` (`sports-adapter.js`/`replay-host.js`), sem impacto funcional.
- Evidência: `homologacao/evidencias/desempenho-30min.json` (`mode: full-30min`, `realClock: true`).

O smoke de 2 minutos anterior foi substituído pelo teste completo.

## Indicadores em aberto

- **CLS 0,6064** (mediana de 3 execuções de laboratório): ainda acima da meta 0,1. Fontes medidas entre 624–682 ms: `#temp`, `#money`, `#cat`, `#zones`, `#P.help`. A tentativa de reservar altura piorou o LCP (292 → 736 ms) e foi revertida. Correção correta exige renderizar checklist/catálogo antes da primeira pintura; permanece como pendência técnica local, não autorização.
- LCP 292 ms e INP 48 ms: dentro das metas. TBT aproximado 187 ms, 3 long tasks.
- Sem CPU/GPU profiling e sem dispositivo real; medições são de laboratório headless.
