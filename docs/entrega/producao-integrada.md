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

## Produção jogável (distinta da demonstração)

O botão **Jogar produção** abre `src/ui/production-play.js`, com 17 etapas executadas pelo jogador:

1. Escolher contrato; 2. responder à visita técnica; 3. validar o plano com a bancada montada; 4. confirmar equipamentos; 5. contratar equipe; 6. conferir materiais; 7. reservar transporte; 8. validar a montagem; 9. configurar as estações; 10. ensaiar; 11. operar (preview, corte, streaming); 12. injetar e recuperar falha; 13. encerrar; 14. devolver recursos; 15. conferir; 16. fechar financeiro; 17. receber avaliação.

Cada ação chama os módulos reais e grava evidência com `demo:false`. Etapas com contrato não avançam por texto digitado. `runProductionDemo()` continua disponível como **Demonstração** e mantém `provenance:'demo'`.

Evidência: `qa_producao_jogavel.py` 6/6, com as 17 etapas concluídas por cliques no navegador (a bancada de referência com redundância é uma fixture de preparação explícita; a montagem em si é exercitada por cliques em `qa_carreira_inicial.py` e `qa_lote1.py`).

## Limitações honestas

- A sessão operacional é local (`onair.operation.stations/1`), não vMix/OBS reais.
- O adaptador de replay consome contratos; não incorpora a partida da branch `eddy/simulacao-replay` nem produz imagens de replay nesta branch.
- Os eventos esportivos usados na demonstração são sintéticos e determinísticos, não um motor de futsal completo.
- Integração hospedada, autenticação e ranking oficial dependem de projeto Supabase autorizado.
