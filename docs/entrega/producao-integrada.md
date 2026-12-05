# Produção integrada — marco P1

Objetivo: demonstrar, em um fluxo único, uma produção de futebol/futsal do contrato à avaliação.

## Fluxo (17 etapas)

briefing → visita → planejamento → seleção → equipe → materiais → transporte → montagem → configuração → ensaio → operação → falhas → encerramento → desmontagem → conferência → fechamento financeiro → avaliação.

## Implementação

- `src/data/production-flow.js`: orquestra os módulos existentes por contratos puros.
- `src/ui/production-flow.js`: painel com demonstração executável.
- `tests/production-flow.test.mjs` e `tests/e2e/qa_producao_integrada.py`.

Reutiliza, sem reimplementar:

- `contracts.js`, `crew.js`, `logistics.js`, `venues.js`, `events.js`;
- `engine/graph.js`, `rehearsal.js`;
- `operation-stations.js` (corte, GC, áudio, streaming, PTZ, diretor);
- `sports-adapter.js` (eventos/câmeras/markers do replay externo);
- `finance.js`, `assessments.js`, `event-cycle.js`.

## Evidência

`runProductionDemo(createProductionFlow({ sport: 'futebol', seed: 1 }))` resulta em:

- 17/17 etapas completas;
- 3 estrelas na bancada de referência;
- 4 fontes derivadas da montagem;
- falha de streaming injetada e recuperada;
- fechamento com lucro e avaliação de competência registrada.

QA real: `qa_producao_integrada.py` 10/10, desktop e 390 px, sem erro de console.

## Limitações honestas

- A sessão operacional é local (`onair.operation.stations/1`), não vMix/OBS reais.
- O adaptador de replay consome contratos; não incorpora a partida da branch `eddy/simulacao-replay` nem produz imagens de replay nesta branch.
- Os eventos esportivos usados na demonstração são sintéticos e determinísticos, não um motor de futsal completo.
- Integração hospedada, autenticação e ranking oficial dependem de projeto Supabase autorizado.
