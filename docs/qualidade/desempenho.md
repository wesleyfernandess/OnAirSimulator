# Desempenho e estabilidade (homologação)

Data: 2026-12-06. Ambiente: Chrome headless via Playwright, 1440×900, `QA_PORT` local de `homologacao/server.port`. **Não generalizar para outros computadores.**

## Como medir

```powershell
$env:PYTHONIOENCODING='utf-8'
$env:QA_PORT=(Get-Content homologacao/server.port -Raw).Trim()
python tests/e2e/qa_desempenho.py
```

O teste mede `requestAnimationFrame` por 3 s em três páginas, calcula FPS médio, p95 do intervalo entre quadros e, quando disponível, heap via `performance.memory`. Também falha se houver erro de console/página.

## Resultado observado

| Página | Quadros | FPS médio | Erros de console |
|---|---:|---:|---:|
| Jogo (`/index.html`) | 182 | 60 | 0 |
| Operação (`/operacao/index.html`) | 182 | 61 | 0 |
| Estações (`/operacao/estacoes.html`) | 182 | 60 | 0 |

Relatório bruto: `homologacao/evidencias/desempenho.json`.

## Medidas adotadas

- `src/ui/perf.js`: monitor de FPS com amostra deslizante, p95 e classificação `good`/`low`/`critical`.
- Escala adaptativa de canvas por qualidade (1.0 / 0.8 / 0.6), sem alterar a lógica dos simuladores.
- `scheduleIdle` com `requestIdleCallback` e fallback `setTimeout`.
- `lazyImage` com `loading="lazy"`/`decoding="async"` e IntersectionObserver quando disponível.
- `ringBuffer` com capacidade fixa para eventos de replay/estações.

## Pendências honestas

- Não foi feito teste prolongado de 30 minutos reais com replay contínuo, GC, áudio e streaming simultâneos.
- Não foram Measures CPU/GPU, nem perfis em 1366×768/tablet nesta rodada.
- O bundle de replay da frente externa (PR #33) não foi medido aqui; a frente permanece em sua própria branch.
