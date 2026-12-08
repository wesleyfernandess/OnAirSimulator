# Planejamento técnico — módulo puro

`src/data/technical-planning.js` extrai a parte de planejamento da homologação
(`eddy/homologacao-expansao`: `src/data/venues.js`, limites de `src/engine/graph.js`)
sem DOM, sem 3D e sem segundo motor. A bancada continua sendo a única fonte de
equipamentos e cabos; catálogo e portas vêm dos dados oficiais da `main`
(`src/data/equipment.js`, `src/data/ports.js`).

## Limites pedagógicos (documentados, não comerciais)

| Tipo | Limite (m) |
|---|---:|
| hdmi | 10 |
| sdi | 100 |
| fiber | 2000 |
| rj45 | 100 |
| xlr | 100 |
| p10 | 30 |

São referências didáticas da homologação para ensinar a escolha do cabo. Não
são especificações de fabricante, garantia de sinal nem distância contratual.
Uma fase pode declarar `cableLimits`/`venueLimits` e uma planta pode declarar
`limits`/`measurements.cableLimits`/`visit.minSdiDistance`; a precedência é
**declarado > derivado do briefing (HDMI) > perfil pedagógico**.

## API

- `venueLimits(phase, opts)` / `cableLimitsFor(venue, opts)` — limites efetivos.
- `floorPlan(bench, opts)` — planta 2D esquemática (11 zonas, piso 60 × 42 m),
  posições determinísticas por `uid`; `x/y` da bancada são pixels do editor e
  **nunca** são copiados como metros.
- `technicalVisit(phase, opts)` — 9 pontos com `title`/`prompt`/`options` em
  pt/en/es e uma resposta correta derivada das notas do briefing.
- `validateVisit(answers, phase, opts)` — nota, `correct`/`wrong`/`missed`,
  `constraints` (tomadas, internet, distância, redundância) e mensagens i18n.
- `materialList(bench, catalog)` / `cableList(bench, catalog, opts)` — itens
  derivados da bancada real. Itens fora do catálogo oficial aparecem com
  `missing: true`; cabos fora de `PORTS` também.
- `planSummary(bench, opts)` — materiais + cabos + visita + limites + avisos
  (`cable-over-limit`, `venue-without-outlet`, `missing-material`,
  `visit-incomplete`, `unknown-cable`).

Comprimentos: um valor explícito (`opts.lengths`, `cable.length`/`meters`) ou
as posições reais de `opts.venue.placements` são medição e podem gerar aviso de
limite excedido. Sem isso, o comprimento vem da planta esquemática e é marcado
como `estimated: true` — nunca gera falso alarme comercial.

Textos (`PLANNING_STRINGS`) e auxiliares puros `tx()`/`t()` cobrem pt/en/es.
O módulo não lê `localStorage`, não toca no DOM e não altera a bancada recebida.
